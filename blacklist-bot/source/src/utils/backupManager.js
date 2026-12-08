// src/utils/backupManager.js
// Sauvegarde datée d'un fichier de src/data/ avant une opération
// destructive (&clearblacklist, &clearinfo / &clearinfo all, &clearsys,
// &clearowner, &clearwl...), pour permettre une restauration manuelle en
// cas d'erreur humaine malgré la confirmation déjà demandée par ces
// commandes.
//
// Organisation : un sous-dossier par jour, au format DD.MM.YYYY (heure
// locale du serveur). Toutes les sauvegardes faites le même jour, quelle
// que soit l'heure ou le fichier concerné, atterrissent dans le même
// sous-dossier :
//   src/data/backups/18.08.2026/blacklist.json.<timestamp>.bak.json
//   src/data/backups/18.08.2026/owners.json.<timestamp>.bak.json

const fs = require("fs");
const path = require("path");
const logger = require("./logger");

const dataDir = path.join(__dirname, "..", "data");
const backupDir = path.join(dataDir, "backups");

// Nombre de sauvegardes conservées par fichier ET par jour (les plus
// anciennes au-delà de cette limite sont supprimées automatiquement, pour
// éviter une croissance illimitée de src/data/backups/).
const MAX_BACKUPS_PER_FILE = 20;

// Retourne le nom du sous-dossier du jour, au format DD.MM.YYYY (heure
// locale).
function getDayFolderName(date = new Date()) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

/**
 * Sauvegarde src/data/<fileName> vers
 * src/data/backups/<DD.MM.YYYY>/<fileName>.<timestamp>.bak.json
 * Ne fait rien (silencieusement, retourne null) si le fichier source
 * n'existe pas encore — rien à sauvegarder dans ce cas.
 * @param {string} fileName ex: "blacklist.json"
 * @returns {string|null} chemin de la sauvegarde créée, ou null
 */
function backupDataFile(fileName) {
  const sourcePath = path.join(dataDir, fileName);
  if (!fs.existsSync(sourcePath)) return null;

  const dayDir = path.join(backupDir, getDayFolderName());
  if (!fs.existsSync(dayDir)) {
    fs.mkdirSync(dayDir, { recursive: true });
  }

  const backupPath = path.join(
    dayDir,
    `${fileName}.${Date.now()}.bak.json`
  );

  try {
    fs.copyFileSync(sourcePath, backupPath);
  } catch (err) {
    logger.error(`Échec de la sauvegarde de ${fileName} : ${err.message}`, "BACKUP");
    return null;
  }

  pruneOldBackups(fileName, dayDir);

  return backupPath;
}

// Supprime les sauvegardes excédentaires les plus anciennes pour un fichier
// donné, DANS le sous-dossier du jour concerné (garde les
// MAX_BACKUPS_PER_FILE plus récentes de ce jour-là).
function pruneOldBackups(fileName, dayDir) {
  try {
    const prefix = `${fileName}.`;
    const entries = fs
      .readdirSync(dayDir)
      .filter((f) => f.startsWith(prefix) && f.endsWith(".bak.json"))
      .sort(); // Le timestamp dans le nom garantit un tri chronologique

    const excess = entries.length - MAX_BACKUPS_PER_FILE;
    if (excess <= 0) return;

    for (const file of entries.slice(0, excess)) {
      fs.unlinkSync(path.join(dayDir, file));
    }
  } catch (err) {
    logger.warn(
      `Échec du nettoyage des anciennes sauvegardes de ${fileName} : ${err.message}`,
      "BACKUP"
    );
  }
}

module.exports = { backupDataFile };