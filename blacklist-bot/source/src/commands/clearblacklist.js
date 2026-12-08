// src/commands/clearblacklist.js
// &clearblacklist   -> demande une confirmation (boutons directement dans le
// container) avant de débannir tout le monde présent dans la Blacklist
// CLASSIQUE (sur tous les serveurs où le bot a la permission de bannir), PUIS
// de retirer ces entrées de la liste. Les blacklists Système (&blsys) ne sont
// jamais touchées par cette commande. Action irréversible.
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change clearblacklist <niveau>).

const {
  ContainerBuilder,
  TextDisplayBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  PermissionsBitField,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getBlacklist, clearClassicBlacklist } = require("../utils/blacklistManager");
const { closeHistoryEntry } = require("../utils/blacklistHistoryManager");
const { backupDataFile } = require("../utils/backupManager");
const logger = require("../utils/logger");

// Débannit userId de tous les serveurs où le bot est présent, a la
// permission BanMembers, et où l'utilisateur est effectivement banni.
async function unbanEverywhere(client, userId, reason) {
  const unbanned = [];
  const failed = [];

  for (const guild of client.guilds.cache.values()) {
    try {
      const me = guild.members.me ?? (await guild.members.fetchMe());
      if (!me.permissions.has(PermissionsBitField.Flags.BanMembers)) {
        continue; // Pas la perm sur ce serveur : on ignore silencieusement
      }

      const existingBan = await guild.bans.fetch(userId).catch(() => null);
      if (!existingBan) continue; // Pas banni ici, rien à faire

      await guild.members.unban(userId, reason);
      unbanned.push(guild.name);
    } catch (err) {
      failed.push(guild.name);
      logger.warn(
        `Impossible de débannir ${userId} sur "${guild.name}" : ${err.message}`,
        "BLACKLIST"
      );
    }
  }

  return { unbanned, failed };
}

module.exports = {
  name: "clearblacklist",
  aliases: ["clearbl"],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   * @param {import("discord.js").Client} client
   */
  async execute(message, args, client) {
    const authorId = message.author.id;
    if (!hasCommandAccess("clearblacklist", authorId)) return;

    const entries = getBlacklist().filter((entry) => entry.type !== "system");

    if (!entries.length) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "La Blacklist classique est déjà vide, rien à faire."
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    const confirmRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("clearblacklist_confirm")
        .setLabel("Confirmer")
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId("clearblacklist_cancel")
        .setLabel("Annuler")
        .setStyle(ButtonStyle.Secondary)
    );

    const container = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `**Cette action va débannir et retirer ${entries.length} membre(s) de la Blacklist classique (les blacklists Système ne sont pas concernées).**\nCette action est irréversible. Confirmer ?`
        )
      )
      .addActionRowComponents(confirmRow);

    const sent = await message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });

    const collector = sent.createMessageComponentCollector({
      time: 30000,
      max: 1,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== authorId) {
        return interaction.reply({
          content: "Tu ne peux pas utiliser ces boutons.",
          ephemeral: true,
        });
      }

      if (interaction.customId === "clearblacklist_confirm") {
        // Le débannissement peut prendre plus de 3s (plusieurs
        // membres/serveurs) : on accuse réception tout de suite pour éviter
        // que le bouton n'expire côté Discord pendant le traitement.
        await interaction.deferUpdate();

        // On récupère la liste à jour au moment de la confirmation, au cas
        // où elle aurait changé entre l'envoi et le clic.
        const currentEntries = getBlacklist().filter((entry) => entry.type !== "system");

        // Sauvegarde datée de blacklist.json AVANT toute modification,
        // malgré la confirmation déjà demandée (voir backupManager.js).
        backupDataFile("blacklist.json");

        // Débannit chaque membre de la Blacklist CLASSIQUE, sur tous les
        // serveurs possibles, et clôture son entrée d'historique (voir &info).
        // Les blacklists Système ne sont ni débannies ni retirées.
        for (const entry of currentEntries) {
          const { unbanned, failed } = await unbanEverywhere(
            client,
            entry.id,
            `Blacklist classique vidée entièrement par : ${message.author.tag}`
          );

          logger.info(
            `Clearblacklist : ${entry.id} débanni sur ${unbanned.length} serveur(s)` +
              (failed.length ? `, échec sur ${failed.length} serveur(s) (${failed.join(", ")})` : ""),
            "BLACKLIST"
          );

          closeHistoryEntry(entry.id, {
            removedAt: Date.now(),
            removedBy: message.author.id,
            removedByUsername: message.author.username,
          });
        }

        clearClassicBlacklist();

        const doneContainer = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            "La liste des Blacklist classique a été entièrement vidée."
          )
        );

        await sent.edit({
          components: [doneContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      } else {
        const cancelContainer = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent("Suppression annulée.")
        );

        await interaction.update({
          components: [cancelContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      }
    });

    collector.on("end", async (collected) => {
      if (collected.size > 0) return; // déjà géré dans "collect"
      try {
        const expiredContainer = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            "Confirmation expirée, aucune suppression effectuée."
          )
        );
        await sent.edit({
          components: [expiredContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      } catch {
        // Message probablement supprimé, on ignore
      }
    });
  },
};