// src/commands/mybl.js
// &mybl -> affiche la liste paginée (10 par page) des utilisateurs que
// l'auteur de la commande a lui-même blacklist.
// Accès géré via src/utils/permissionsManager.js (défaut : Systems et
// Owners, modifiable via &change mybl <niveau>).

const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getBlacklist } = require("../utils/blacklistManager");

const PAGE_SIZE = 10;

// Formatte une entrée exactement comme demandé :
// **Utilisateur :** <@id> (ID: id)
// **Raison :** ...
// **Date :** ...
// **Auteur :** <@addedBy>
function formatEntry(entry) {
  const dateStr = entry.addedAt
    ? new Date(entry.addedAt).toLocaleString()
    : "Inconnue";
  const reason = entry.reason || "Aucune raison spécifiée.";
  const authorMention = entry.addedBy ? `<@${entry.addedBy}>` : "Inconnu";

  return (
    `**Utilisateur :** <@${entry.id}> (ID: ${entry.id})\n` +
    `**Raison :** ${reason}\n` +
    `**Date :** ${dateStr}\n` +
    `**Auteur :** ${authorMention}`
  );
}

function buildListContainer(entries, page, disableButtons = false) {
  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageEntries = entries.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const container = new ContainerBuilder();

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`# Liste des Blacklists`)
  );

  container.addSeparatorComponents(new SeparatorBuilder());

  const listContent = pageEntries.length
    ? pageEntries.map(formatEntry).join("\n\n")
    : "*Tu n'as blacklist personne pour le moment.*";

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
        .setCustomId(`mybl_prev_${clamped}`)
        .setEmoji("⬅️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped === 0),
      new ButtonBuilder()
        .setCustomId(`mybl_next_${clamped}`)
        .setEmoji("➡️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped >= totalPages - 1)
    );
    container.addActionRowComponents(row);
  }

  return { container, totalPages, clamped };
}

module.exports = {
  name: "mybl",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   */
  async execute(message) {
    const authorId = message.author.id;
    if (!hasCommandAccess("mybl", authorId)) return;

    const myEntries = getBlacklist().filter((e) => e.addedBy === authorId);
    const { container, totalPages } = buildListContainer(myEntries, 0);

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
      if (interaction.user.id !== authorId) {
        return interaction.reply({
          content: "Tu ne peux pas utiliser ces boutons.",
          ephemeral: true,
        });
      }

      const [, direction, pageStr] = interaction.customId.split("_");
      const currentPage = parseInt(pageStr, 10);
      const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

      const currentEntries = getBlacklist().filter(
        (e) => e.addedBy === authorId
      );
      const { container: updatedContainer } = buildListContainer(
        currentEntries,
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
        const currentEntries = getBlacklist().filter(
          (e) => e.addedBy === authorId
        );
        const { container: disabledContainer } = buildListContainer(
          currentEntries,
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