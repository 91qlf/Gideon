// src/commands/info.js
// &info @user / &info <id>
// Affiche l'historique complet des blacklists d'un utilisateur : toutes les
// fois où il a été blacklist (classique ou système), avec raison, date,
// auteur, et statut (toujours actif / retiré + par qui + quand), sous forme
// de container paginé (5 par page). Contrairement à &blinfo (qui ne montre
// que la blacklist active en cours), &info montre tout l'historique, y
// compris les blacklists déjà retirées.
// Accès géré via src/utils/permissionsManager.js (défaut : Whitelist et
// au-dessus, modifiable via &change info <niveau>).

const {
  ContainerBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { isBlacklisted, getBlacklistEntry } = require("../utils/blacklistManager");
const { getUserHistory } = require("../utils/blacklistHistoryManager");
const { resolveUser } = require("../utils/resolveUser");

const PAGE_SIZE = 5;

// Formatte une entrée d'historique : date, type, raison, auteur, statut.
function formatEntry(entry) {
  const addedDateStr = entry.addedAt
    ? `<t:${Math.floor(entry.addedAt / 1000)}:F>`
    : "Inconnue";
  const type = entry.type === "system" ? "Système" : "Classique";
  const reason = entry.reason || "Aucune raison spécifiée.";
  const addedByMention = entry.addedBy ? `<@${entry.addedBy}>` : "Inconnu";

  const statusStr = entry.removedAt
    ? `Retiré le <t:${Math.floor(entry.removedAt / 1000)}:F> par ${
        entry.removedBy ? `<@${entry.removedBy}>` : "Inconnu"
      }`
    : "Toujours actif";

  return (
    `**Blacklist du :** ${addedDateStr}\n` +
    `**Type :** ${type}\n` +
    `**Raison :** ${reason}\n` +
    `**Ajouté par :** ${addedByMention}\n` +
    `**Statut :** ${statusStr}`
  );
}

function buildInfoContainer(target, entries, page, disableButtons = false) {
  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageEntries = entries.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const currentEntry = isBlacklisted(target.id)
    ? getBlacklistEntry(target.id)
    : null;
  const currentStatus = currentEntry
    ? `Blacklist`
    : "Non blacklist";

  const section = new SectionBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# <:search:1579807638407876758> Informations sur <@${target.id}>`),
      new TextDisplayBuilder().setContent(
        `**ID :** ${target.id}\n**Tag :** ${target.username}\n**Statut actuel :** ${currentStatus}`
      )
    )
    .setThumbnailAccessory(
      new ThumbnailBuilder().setURL(target.displayAvatarURL())
    );

  const container = new ContainerBuilder().addSectionComponents(section);
  container.addSeparatorComponents(new SeparatorBuilder());

  const listContent = pageEntries.length
    ? pageEntries.map(formatEntry).join("\n\n")
    : "*Aucune blacklist enregistrée pour cet utilisateur.*";

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(listContent)
  );

  container.addSeparatorComponents(new SeparatorBuilder());
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `-# Page ${clamped + 1}/${totalPages} - Entrées : ${entries.length}`
    )
  );

  if (totalPages > 1) {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`info_prev_${clamped}`)
        .setEmoji("⬅️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped === 0),
      new ButtonBuilder()
        .setCustomId(`info_next_${clamped}`)
        .setEmoji("➡️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped >= totalPages - 1)
    );
    container.addActionRowComponents(row);
  }

  return { container, totalPages, clamped };
}

module.exports = {
  name: "info",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    if (!hasCommandAccess("info", message.author.id)) return;

    const { user: target } = await resolveUser(message, args);
    if (!target) return;

    const entries = getUserHistory(target.id);
    const { container, totalPages } = buildInfoContainer(target, entries, 0);

    const sent = await message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });

    if (totalPages <= 1) return;

    const collector = sent.createMessageComponentCollector({
      time: 120000,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== message.author.id) {
        return interaction.reply({
          content: "Tu ne peux pas utiliser ces boutons.",
          ephemeral: true,
        });
      }

      const [, direction, pageStr] = interaction.customId.split("_");
      const currentPage = parseInt(pageStr, 10);
      const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

      const { container: updatedContainer } = buildInfoContainer(
        target,
        getUserHistory(target.id),
        newPage
      );

      await interaction.update({
        components: [updatedContainer],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    });

    collector.on("end", async (collected, reason) => {
      if (reason === "messageDelete") return;
      try {
        const lastPage = collected.size
          ? parseInt(collected.last().customId.split("_")[2], 10) +
            (collected.last().customId.split("_")[1] === "next" ? 1 : -1)
          : 0;
        const { container: disabledContainer } = buildInfoContainer(
          target,
          getUserHistory(target.id),
          lastPage,
          true
        );
        await sent.edit({
          components: [disabledContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      } catch {
        // Message probablement supprimé, on ignore
      }
    });
  },
};