// src/commands/clearinfo.js
// &clearinfo @user / &clearinfo <id>
//   -> demande une confirmation (boutons directement dans le container)
//      avant de supprimer définitivement tout l'historique des blacklists
//      (visible via &info) d'un utilisateur précis. N'affecte PAS son
//      statut de blacklist actuel (blacklist.json / &bl / &blsys / &unbl) :
//      ça ne touche que l'historique. Action irréversible.
// &clearinfo all
//   -> même chose mais pour TOUT LE MONDE (remplace l'ancienne commande
//      &clearallinfo, désormais fusionnée ici).
// Une sauvegarde datée de blacklistHistory.json est faite avant toute
// suppression (voir src/utils/backupManager.js).
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change clearinfo <niveau> — s'applique aux deux usages,
// individuel et "all").

const {
  ContainerBuilder,
  TextDisplayBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const {
  getUserHistory,
  clearUserHistory,
  clearAllHistory,
} = require("../utils/blacklistHistoryManager");
const { backupDataFile } = require("../utils/backupManager");
const { resolveUser } = require("../utils/resolveUser");

function reply(message, text) {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(text)
  );
  return message.channel.send({
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

module.exports = {
  name: "clearinfo",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    const authorId = message.author.id;
    if (!hasCommandAccess("clearinfo", authorId)) return;

    // --- &clearinfo all : supprime l'historique de TOUT LE MONDE
    // (ancien comportement de &clearallinfo) ---
    if (args[0] && args[0].toLowerCase() === "all") {
      const confirmRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("clearinfo_all_confirm")
          .setLabel("Confirmer")
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId("clearinfo_all_cancel")
          .setLabel("Annuler")
          .setStyle(ButtonStyle.Secondary)
      );

      const container = new ContainerBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            "**Cette action va supprimer définitivement l'historique des blacklists (`&info`) de TOUT LE MONDE.**\nCette action est irréversible. Confirmer ?"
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

        if (interaction.customId === "clearinfo_all_confirm") {
          // Sauvegarde datée de blacklistHistory.json AVANT toute
          // modification, malgré la confirmation déjà demandée.
          backupDataFile("blacklistHistory.json");
          clearAllHistory();

          const doneContainer = new ContainerBuilder().addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              "L'historique des blacklists de tout le monde a été entièrement supprimé."
            )
          );

          await interaction.update({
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

      return;
    }

    // --- &clearinfo @user / <id> : comportement individuel d'origine ---
    const { user: target } = await resolveUser(message, args);

    if (!target) {
      return reply(
        message,
        "Utilisation : `&clearinfo @utilisateur` ou `&clearinfo <id>`.\nUtilise `&clearinfo all` pour supprimer l'historique de tout le monde."
      );
    }

    const existing = getUserHistory(target.id);
    if (!existing.length) {
      return reply(
        message,
        `<@${target.id}> n'a aucun historique de blacklist enregistré.`
      );
    }

    const confirmRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("clearinfo_confirm")
        .setLabel("Confirmer")
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId("clearinfo_cancel")
        .setLabel("Annuler")
        .setStyle(ButtonStyle.Secondary)
    );

    const container = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `**Cette action va supprimer définitivement l'historique des blacklists (\`&info\`) de <@${target.id}> (${existing.length} entrée(s)).**\nCette action est irréversible. Confirmer ?`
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

      if (interaction.customId === "clearinfo_confirm") {
        // Sauvegarde datée de blacklistHistory.json AVANT toute
        // modification, malgré la confirmation déjà demandée.
        backupDataFile("blacklistHistory.json");
        clearUserHistory(target.id);

        const doneContainer = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `L'historique des blacklists (\`&info\`) de <@${target.id}> a été entièrement supprimé.`
          )
        );

        await interaction.update({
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