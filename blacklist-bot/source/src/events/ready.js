// src/events/ready.js
const logger = require("../utils/logger");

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
  },
};