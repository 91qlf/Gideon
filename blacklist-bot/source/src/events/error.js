// src/events/logs/error.js
const logger = require("../utils/logger");

module.exports = {
  name: "error",
  once: false,

  /**
   * @param {Error} error
   */
  async execute(error) {
    logger.error(`Erreur client Discord : ${error.message}`, "CLIENT_ERROR");
    console.error(error);
  },
};