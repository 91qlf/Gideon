// src/commands/mybl.js
// &mybl -> affiche la liste paginée (10 par page) des utilisateurs que
// l'auteur de la commande a lui-même blacklist.
// Accès géré via src/utils/permissionsManager.js (défaut : Systems et
// Owners, modifiable via &change mybl <niveau>).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { hasCommandAccess } = require("../utils/permissionsManager");
const { getBlacklist } = require("../utils/blacklistManager");
const ui = require("../utils/ui");

const ICON = "mybl";
const TITLE = "Mes blacklists";
const PAGE_SIZE = 10;

// Une entrée : utilisateur, raison en citation, date et auteur en petit.
function formatEntry(entry) {
  const dateStr = entry.addedAt
    ? `<t:${Math.floor(entry.addedAt / 1000)}:F>`
    : "Date inconnue";
  const reason = entry.reason || "Aucune raison spécifiée.";
  const authorMention = entry.addedBy ? `<@${entry.addedBy}>` : "Inconnu";

  return (
    `<@${entry.id}> · \`${entry.id}\`\n` +
    `${ui.quote(reason)}\n` +
    `-# ${dateStr} · par ${authorMention}`
  );
}

function buildListContainer(entries, page, disableButtons = false) {
  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageEntries = entries.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const container = ui.panel(ICON, TITLE, "Blacklists actives que tu as ajoutées");
  ui.separator(container);

  ui.addText(
    container,
    pageEntries.length
      ? pageEntries.map(formatEntry).join("\n\n")
      : ui.quote("Tu n'as blacklist personne pour le moment.")
  );

  ui.separator(container);
  ui.addText(
    container,
    `-# Page ${clamped + 1}/${totalPages} · ${ui.plural(entries.length, "entrée")}`
  );

  if (totalPages > 1) {
    container.addActionRowComponents(ui.pager("mybl", clamped, totalPages, disableButtons));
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

    const sent = await ui.send(message, container);

    if (totalPages <= 1) return;

    const collector = sent.createMessageComponentCollector({
      time: 120000,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== authorId) {
        return ui.notYours(interaction);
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

      await interaction.update(ui.payload(updatedContainer));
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
        await sent.edit(ui.payload(disabledContainer));
      } catch {
        // Message probablement supprimé, on ignore
      }
    });
  },
};
