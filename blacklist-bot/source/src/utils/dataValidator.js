// src/utils/dataValidator.js
// Vérifie, au démarrage du bot, que tous les fichiers JSON de src/data/
// sont bien formés (JSON valide + bon type : array/object attendu).
//
// Pourquoi ce check existe : sans lui, un fichier corrompu (JSON invalide)
// était "réparé" SILENCIEUSEMENT par le try/catch de chaque manager
// (getBlacklist(), getWhitelist(), etc.), qui retombe alors sur une valeur
// par défaut vide sans prévenir personne. Le vrai danger : au prochain
// save*() (ex: un simple &wl @user), ce fichier vide écrase DÉFINITIVEMENT
// le contenu corrompu — donc les vraies données, potentiellement toujours
// présentes dans le fichier corrompu, sont perdues sans qu'on s'en rende
// compte.
//
// Avec ce check : le problème est détecté AVANT qu'aucune commande ne
// tourne, un message clair est loggé, le fichier corrompu est sauvegardé
// tel quel dans src/data/corrupted/ pour inspection manuelle, puis le
// fichier original est réinitialisé à sa valeur par défaut.

const fs = require("fs");
const path = require("path");
const logger = require("./logger");

const dataDir = path.join(__dirname, "..", "data");
const corruptedDir = path.join(dataDir, "corrupted");

// Schéma attendu par fichier : type (array/object) + valeur par défaut à
// utiliser en cas de corruption. À garder synchronisé avec les managers de
// src/utils/*Manager.js si de nouveaux fichiers de données sont ajoutés.
const SCHEMA = {
  "blacklist.json": { type: "array", default: [] },
  "blacklistHistory.json": { type: "array", default: [] },
  "owners.json": { type: "array", default: [] },
  "whitelist.json": { type: "array", default: [] },
  "systems.json": { type: "array", default: [] },
  "permissions.json": { type: "object", default: {} },
  "userPermissions.json": { type: "object", default: {} },
  "config.json": { type: "object", default: {} },
  "stopbl.json": {
    type: "object",
    default: { until: null, setBy: null, setAt: null },
  },
};

function matchesType(value, type) {
  if (type === "array") return Array.isArray(value);
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// À appeler une fois, au tout début du démarrage du bot (avant login).
function validateDataFiles() {
  if (!fs.existsSync(dataDir)) {
    // Rien à valider, les managers créeront les fichiers par défaut au
    // premier appel.
    return;
  }

  let corruptedCount = 0;

  for (const [fileName, schema] of Object.entries(SCHEMA)) {
    const filePath = path.join(dataDir, fileName);
    if (!fs.existsSync(filePath)) continue;

    let raw;
    try {
      raw = fs.readFileSync(filePath, "utf8");
    } catch (err) {
      logger.error(`Impossible de lire ${fileName} : ${err.message}`, "DATA_CHECK");
      continue;
    }

    let valid = true;
    try {
      const parsed = JSON.parse(raw);
      if (!matchesType(parsed, schema.type)) valid = false;
    } catch {
      valid = false;
    }

    if (valid) continue;

    corruptedCount++;

    // Sauvegarde le fichier corrompu tel quel pour inspection/récupération
    // manuelle, au lieu de le laisser être écrasé silencieusement plus tard.
    if (!fs.existsSync(corruptedDir)) {
      fs.mkdirSync(corruptedDir, { recursive: true });
    }
    const backupPath = path.join(
      corruptedDir,
      `${fileName}.${Date.now()}.corrupted`
    );
    try {
      fs.copyFileSync(filePath, backupPath);
    } catch (err) {
      logger.error(
        `Échec de la sauvegarde du fichier corrompu ${fileName} : ${err.message}`,
        "DATA_CHECK"
      );
    }

    fs.writeFileSync(filePath, JSON.stringify(schema.default, null, 2));

    logger.error(
      `${fileName} était corrompu ou mal formé. Original sauvegardé dans src/data/corrupted/, fichier réinitialisé à sa valeur par défaut.`,
      "DATA_CHECK"
    );
  }

  if (corruptedCount > 0) {
    logger.warn(
      `${corruptedCount} fichier(s) de données corrompu(s) détecté(s) et réinitialisé(s) au démarrage. Vérifie src/data/corrupted/.`,
      "DATA_CHECK"
    );
  } else {
    logger.success("Tous les fichiers de données sont valides.", "DATA_CHECK");
  }
}

module.exports = { validateDataFiles };