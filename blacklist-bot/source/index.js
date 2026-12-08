// index.js — point d'entrée du bot, à la racine du projet
require("dotenv").config();

const { Client, GatewayIntentBits, Partials, Collection } = require("discord.js");
const logger = require("./src/utils/logger");
const { validateDataFiles } = require("./src/utils/dataValidator");
const commandHandler = require("./src/handlers/commandHandler");
const eventHandler = require("./src/handlers/eventHandler");

// Vérifie l'intégrité de tous les fichiers JSON de src/data/ AVANT de
// charger la moindre commande ou de se connecter à Discord (voir
// src/utils/dataValidator.js). Un fichier corrompu est sauvegardé dans
// src/data/corrupted/ puis réinitialisé, avec un message clair en log.
validateDataFiles();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Message, Partials.Channel],
});

// Préfixe et collections disponibles partout via le client
client.prefix = process.env.PREFIX || "!";
client.commands = new Collection();
client.aliases = new Collection();

// Chargement des commandes et events au démarrage (pas de script de déploiement séparé)
commandHandler(client);
eventHandler(client);

client.login(process.env.TOKEN).catch((err) => {
  logger.error(`Impossible de se connecter : ${err.message}`, "LOGIN");
  process.exit(1);
});