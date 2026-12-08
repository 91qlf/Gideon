// src/commands/blinfo.js
// &blinfo <id> / &blinfo @user
// Affiche les informations de la Blacklist pour un utilisateur, sous forme
// de container (Components V2), avec l'avatar de la cible en vignette.
// Ne fonctionne que si la cible est effectivement dans la Blacklist.
// Accès géré via src/utils/permissionsManager.js (défaut : Whitelist et
// au-dessus, modifiable via &change blinfo <niveau>).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { hasCommandAccess } = require("../utils/permissionsManager");
const { getBlacklistEntry } = require("../utils/blacklistManager");
const { resolveUser } = require("../utils/resolveUser");
const ui = require("../utils/ui");

const ICON = "blinfo";
const TITLE = "Fiche blacklist";

function sendError(message, text) {
  return ui.send(message, ui.failure(ICON, TITLE, text));
}

module.exports = {
  name: "blinfo",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    if (!hasCommandAccess("blinfo", message.author.id)) return;

    const { user: target, isBot } = await resolveUser(message, args);
    if (isBot) {
      return sendError(message, "Les bots ne peuvent pas figurer dans la Blacklist.");
    }
    if (!target) {
      return sendError(message, "Merci d'indiquer l'ID ou de mentionner l'utilisateur à vérifier.");
    }

    const entry = getBlacklistEntry(target.id);

    // La cible doit être blacklist pour que la commande fonctionne.
    if (!entry) {
      return sendError(message, `<@${target.id}> ne figure pas dans la Blacklist.`);
    }

    const authorMention = entry.addedBy
      ? `<@${entry.addedBy}>${entry.addedByUsername ? ` (${entry.addedByUsername})` : ""}`
      : "Inconnu";
    const dateStr = entry.addedAt
      ? `<t:${Math.floor(entry.addedAt / 1000)}:F>`
      : "Inconnue";
    const reason = entry.reason || "Aucune raison spécifiée.";

    const container = ui.panel(
      ICON,
      TITLE,
      `${target.username} · ${target.id}`,
      target.displayAvatarURL(),
      ui.field("Utilisateur sur la blacklist", `<@${target.id}>`)
    );
    ui.separator(container);

    const fields = [];
    if (entry.type === "system") {
      fields.push(ui.field("Type", "Blacklist système"));
    }
    fields.push(
      ui.field("Auteur", authorMention),
      ui.field("Date du blacklist", dateStr),
      ui.field("Raison du blacklist", ui.quote(reason))
    );
    ui.addText(container, fields.join("\n"));

    return ui.send(message, container);
  },
};
