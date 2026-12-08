// src/events/logs/guildCreate.js
const logger = require("../utils/logger");

module.exports = {
  name: "guildCreate",
  once: false,

  /**
   * @param {import("discord.js").Guild} guild
   */
  async execute(guild) {
    logger.event(`Bot ajouté sur le serveur "${guild.name}" (${guild.id})`, "GUILD_CREATE");
  },
};