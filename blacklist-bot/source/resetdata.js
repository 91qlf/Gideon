// resetdata.js — à placer à la racine du projet (à côté de index.js)
// Usage : node resetdata.js
//
// Remet à zéro toutes les données de test du bot (src/data/*.json) :
// blacklist, historique des blacklists, whitelist, owners, systems,
// overrides de permissions (&change), et le blocage &stopbl.
//
// Ne touche PAS à config.json (image de &help) : ce n'est pas une donnée
// de test, c'est un réglage du bot. Supprime ce bloc dans DATA_DEFAULTS
// ci-dessous si tu veux quand même le réinitialiser.
//
// Une sauvegarde de chaque fichier est faite avant écrasement, via
// src/utils/backupManager.js — donc rangée dans le même sous-dossier du
// jour (src/data/backups/DD.MM.YYYY/) que les backups faites par les
// commandes &clear... du bot.

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { backupDataFile } = require("./src/utils/backupManager");
const { getOwnerIds } = require("./src/utils/systemsManager");

const dataDir = path.join(__dirname, "src", "data");

const DATA_DEFAULTS = {
  "blacklist.json": [],
  "blacklistHistory.json": [],
  "owners.json": [],
  "whitelist.json": [],
  // systems.json est reseedé avec OWNER_ID (.env), comme au tout premier
  // démarrage du bot (voir src/utils/systemsManager.js).
  "systems.json": getOwnerIds(),
  "permissions.json": {},
  "userPermissions.json": {},
  "stopbl.json": { until: null, setBy: null, setAt: null },
  // "config.json": {}, // décommente si tu veux aussi vider &helpimage
};

function resetFile(fileName, defaultValue) {
  // Sauvegarde avant écrasement (no-op si le fichier n'existe pas encore).
  backupDataFile(fileName);

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const filePath = path.join(dataDir, fileName);
  fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2));
  console.log(`✔ ${fileName} réinitialisé.`);
}

console.log("Réinitialisation des données du système...\n");

for (const [fileName, defaultValue] of Object.entries(DATA_DEFAULTS)) {
  resetFile(fileName, defaultValue);
}

console.log("\nTerminé. Une sauvegarde des anciens fichiers a été faite dans src/data/backups/<jour>/.");