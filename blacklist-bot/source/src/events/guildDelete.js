// src/events/logs/guildDelete.js
const logger = require("../utils/logger");

module.exports = {
  name: "guildDelete",
  once: false,

  /**
   * @param {import("discord.js").Guild} guild
   */
  async execute(guild) {
    logger.event(`Bot retiré du serveur "${guild.name}" (${guild.id})`, "GUILD_DELETE");
  },
};