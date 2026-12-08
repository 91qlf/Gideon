// src/handlers/commandHandler.js
// Charge dynamiquement toutes les commandes préfixe présentes dans src/commands
// Le "déploiement" (chargement) se fait au démarrage du bot, pas via un script séparé.

const fs = require("fs");
const path = require("path");
const logger = require("../utils/logger");

/**
 * @param {import("discord.js").Client} client
 */
module.exports = (client) => {
  const commandsPath = path.join(__dirname, "..", "commands");

  if (!fs.existsSync(commandsPath)) {
    logger.warn("Aucun dossier src/commands trouvé.", "COMMANDS");
    return;
  }

  const commandFiles = fs
    .readdirSync(commandsPath)
    .filter((file) => file.endsWith(".js"));

  let loaded = 0;

  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    delete require.cache[require.resolve(filePath)];
    const command = require(filePath);

    if (!command?.name || typeof command.execute !== "function") {
      logger.warn(`Commande invalide ignorée : ${file}`, "COMMANDS");
      continue;
    }

    client.commands.set(command.name, command);

    if (Array.isArray(command.aliases)) {
      for (const alias of command.aliases) {
        client.aliases.set(alias, command.name);
      }
    }

    logger.success(`Commande chargée : ${command.name}`, "COMMANDS");
    loaded++;
  }

  logger.success(`${loaded} commande(s) préfixe chargée(s).`, "COMMANDS");
};