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

const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MessageFlags,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getBlacklist } = require("../utils/blacklistManager");
const { getHistory } = require("../utils/blacklistHistoryManager");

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
          .map(([id, count], i) => `**${i + 1}.** <@${id}> - ${count} ajout(s)`)
          .join("\n")
      : "*Aucune donnée.*";

    const container = new ContainerBuilder();

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent("# Statistiques de la Blacklist")
    );

    container.addSeparatorComponents(new SeparatorBuilder());

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `**Total actif :** ${active.length} (Classique : ${activeClassic} - Système : ${activeSystem})\n` +
          `**Ajouts sur 24h :** ${last24h}\n` +
          `**Ajouts sur 7 jours :** ${last7d}\n` +
          `**Total d'ajouts enregistrés (historique) :** ${history.length}`
      )
    );

    container.addSeparatorComponents(new SeparatorBuilder());

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `**Top ${TOP_COUNT} ajouteurs (historique complet) :**\n${topContent}`
      )
    );

    return message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  },
};