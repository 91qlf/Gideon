// src/events/ready.js
// Au démarrage : statut, logs, puis chargement des emojis custom du bot
// (voir src/utils/emojis.js : les emojis manquants sont importés
// automatiquement depuis assets/emojis/).

const logger = require("../utils/logger");
const { loadEmojis } = require("../utils/emojis");

module.exports = {
  name: "ready",
  once: true,

  /**
   * @param {import("discord.js").Client} client
   */
  async execute(client) {
    // Statut DND, sans activité/statut personnalisé pour le moment
    client.user.setPresence({
      status: "dnd",
      activities: [],
    });

    logger.success(`Connecté en tant que ${client.user.tag}`, "READY");
    logger.info(`Présent sur ${client.guilds.cache.size} serveur(s)`, "READY");

    await loadEmojis(client);
  },
};
