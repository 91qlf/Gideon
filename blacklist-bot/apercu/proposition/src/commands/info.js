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
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { hasCommandAccess } = require("../utils/permissionsManager");
const { isBlacklisted, getBlacklistEntry } = require("../utils/blacklistManager");
const { getUserHistory } = require("../utils/blacklistHistoryManager");
const { resolveUser } = require("../utils/resolveUser");
const ui = require("../utils/ui");

const ICON = "info";
const TITLE = "Historique";
const PAGE_SIZE = 5;

// Une entrée d'historique : date en gras + type, raison en citation, puis
// auteur et statut en petit.
function formatEntry(entry) {
  const addedDateStr = entry.addedAt
    ? `<t:${Math.floor(entry.addedAt / 1000)}:F>`
    : "Date inconnue";
  const type = entry.type === "system" ? "Système" : "Classique";
  const reason = entry.reason || "Aucune raison spécifiée.";
  const addedByMention = entry.addedBy ? `<@${entry.addedBy}>` : "Inconnu";

  const statusStr = entry.removedAt
    ? `Retiré le <t:${Math.floor(entry.removedAt / 1000)}:F> par ${
        entry.removedBy ? `<@${entry.removedBy}>` : "Inconnu"
      }`
    : "Toujours actif";

  return (
    `**${addedDateStr}** · ${type}\n` +
    `${ui.quote(reason)}\n` +
    `-# Ajouté par ${addedByMention} · ${statusStr}`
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

  const container = ui.panel(
    ICON,
    TITLE,
    `${target.username} · ${target.id}`,
    target.displayAvatarURL(),
    `${ui.field("Utilisateur", `<@${target.id}>`)}\n${ui.field("Statut actuel", currentStatus)}`
  );
  ui.separator(container);

  ui.addText(
    container,
    pageEntries.length
      ? pageEntries.map(formatEntry).join("\n\n")
      : ui.quote("Aucune blacklist enregistrée pour cet utilisateur.")
  );

  ui.separator(container);
  ui.addText(
    container,
    `-# Page ${clamped + 1}/${totalPages} · ${ui.plural(entries.length, "entrée")}`
  );

  if (totalPages > 1) {
    container.addActionRowComponents(ui.pager("info", clamped, totalPages, disableButtons));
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

    const sent = await ui.send(message, container);

    if (totalPages <= 1) return;

    const collector = sent.createMessageComponentCollector({
      time: 120000,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== message.author.id) {
        return ui.notYours(interaction);
      }

      const [, direction, pageStr] = interaction.customId.split("_");
      const currentPage = parseInt(pageStr, 10);
      const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

      const { container: updatedContainer } = buildInfoContainer(
        target,
        getUserHistory(target.id),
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
        const { container: disabledContainer } = buildInfoContainer(
          target,
          getUserHistory(target.id),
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
