// src/utils/stopblManager.js
// Gère le blocage temporaire des ajouts à la Blacklist (&stopbl), réservé
// aux Systems et au System+ pendant la durée définie. Persisté dans
// src/data/stopbl.json pour survivre à un redémarrage du bot.

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "stopbl.json");

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(
      dataPath,
      JSON.stringify({ until: null, setBy: null, setAt: null }, null, 2)
    );
  }
}

function getStopBl() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null
      ? parsed
      : { until: null, setBy: null, setAt: null };
  } catch {
    return { until: null, setBy: null, setAt: null };
  }
}

function saveStopBl(data) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

// Active le blocage jusqu'à `until` (timestamp en ms). `setBy` = ID de
// l'auteur de la commande &stopbl, pour info/traçabilité.
function setStopBl(until, setBy) {
  saveStopBl({ until, setBy: setBy ?? null, setAt: Date.now() });
  return until;
}

// Désactive le blocage immédiatement (&stopbl off).
function clearStopBl() {
  saveStopBl({ until: null, setBy: null, setAt: null });
  return null;
}

// Retourne l'échéance en cours (ms), ou null si aucun blocage actif/expiré.
// Un blocage dont l'échéance est passée est considéré comme inactif (mais
// n'est pas nettoyé automatiquement du fichier, sans incidence sur le
// comportement).
function getStopBlUntil() {
  const { until } = getStopBl();
  if (!until || until <= Date.now()) return null;
  return until;
}

function isStopBlActive() {
  return getStopBlUntil() !== null;
}

module.exports = {
  getStopBl,
  setStopBl,
  clearStopBl,
  getStopBlUntil,
  isStopBlActive,
};