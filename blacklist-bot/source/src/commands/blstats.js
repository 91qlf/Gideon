// src/commands/blstats.js
// &blstats -> statistiques globales sur la Blacklist :
//   - total actif (classique / système)
//   - nombre d'ajouts sur les 24 dernières heures et les 7 derniers jours
//     (calculé sur tout l'historique, y compris les blacklists déjà
//     retirées, via src/utils/blacklistHistoryManager.js)
//   - top ajouteurs (généralisation de &mybl à tout le monde), calculé sur
//     l'historique complet
// Accès géré via src/utils/permissionsManager.js (défaut : System,
// modifiable via &change blstats <niveau> — le System+ y a donc toujours
// accès également).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { hasCommandAccess } = require("../utils/permissionsManager");
const { getBlacklist } = require("../utils/blacklistManager");
const { getHistory } = require("../utils/blacklistHistoryManager");
const ui = require("../utils/ui");

const ICON = "blstats";
const TITLE = "Statistiques";
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const TOP_COUNT = 5;

module.exports = {
  name: "blstats",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   */
  async execute(message) {
    if (!hasCommandAccess("blstats", message.author.id)) return;

    const now = Date.now();
    const active = getBlacklist();
    const history = getHistory();

    const activeClassic = active.filter((e) => e.type !== "system").length;
    const activeSystem = active.filter((e) => e.type === "system").length;

    const last24h = history.filter(
      (e) => e.addedAt && now - e.addedAt <= DAY_MS
    ).length;
    const last7d = history.filter(
      (e) => e.addedAt && now - e.addedAt <= WEEK_MS
    ).length;

    // Top ajouteurs : généralisation de &mybl, calculé sur tout
    // l'historique (ajouts, y compris ceux déjà retirés depuis).
    const counts = new Map();
    for (const entry of history) {
      if (!entry.addedBy) continue;
      counts.set(entry.addedBy, (counts.get(entry.addedBy) || 0) + 1);
    }
    const top = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_COUNT);

    const topContent = top.length
      ? top
          .map(([id, count], i) => `\`${i + 1}\` <@${id}> · ${count} ajout(s)`)
          .join("\n")
      : ui.quote("Aucune donnée.");

    const container = ui.panel(ICON, TITLE, "Blacklist active et historique complet");
    ui.separator(container);

    ui.addText(
      container,
      ui.field("Total actif", `${active.length} (classique : ${activeClassic} · système : ${activeSystem})`),
      ui.field("Ajouts sur 24 h", `${last24h}`),
      ui.field("Ajouts sur 7 jours", `${last7d}`),
      ui.field("Total d'ajouts enregistrés", `${history.length}`)
    );

    ui.separator(container);

    ui.addText(container, ui.field(`Top ${TOP_COUNT} des ajouteurs`, topContent));

    return ui.send(message, container);
  },
};
