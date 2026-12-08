// src/handlers/eventHandler.js
// Charge dynamiquement tous les events du dossier src/events, y compris les
// sous-dossiers comme src/events/logs. Chargement fait au démarrage du bot.

const fs = require("fs");
const path = require("path");
const logger = require("../utils/logger");

/**
 * Récupère récursivement tous les fichiers .js d'un dossier
 * @param {string} dir
 * @returns {string[]}
 */
function getAllFiles(dir) {
  let results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(getAllFiles(fullPath));
    } else if (entry.name.endsWith(".js")) {
      results.push(fullPath);
    }
  }

  return results;
}

/**
 * @param {import("discord.js").Client} client
 */
module.exports = (client) => {
  const eventsPath = path.join(__dirname, "..", "events");

  if (!fs.existsSync(eventsPath)) {
    logger.warn("Aucun dossier src/events trouvé.", "EVENTS");
    return;
  }

  const eventFiles = getAllFiles(eventsPath);
  let loaded = 0;

  for (const filePath of eventFiles) {
    delete require.cache[require.resolve(filePath)];
    const event = require(filePath);

    if (!event?.name || typeof event.execute !== "function") {
      logger.warn(`Event invalide ignoré : ${path.relative(eventsPath, filePath)}`, "EVENTS");
      continue;
    }

    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args, client));
    } else {
      client.on(event.name, (...args) => event.execute(...args, client));
    }

    logger.success(`Event chargé : ${event.name}`, "EVENTS");
    loaded++;
  }

  logger.success(`${loaded} event(s) chargé(s).`, "EVENTS");
};