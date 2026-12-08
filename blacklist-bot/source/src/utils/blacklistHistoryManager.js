// src/utils/blacklistHistoryManager.js
// Historique complet des blacklists : contrairement à blacklist.json (qui ne
// garde qu'une entrée active et la supprime définitivement au &unbl), ce
// fichier conserve TOUTES les blacklists qu'une personne a eues, y compris
// celles déjà retirées. Utilisé par &info.

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "blacklistHistory.json");

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(dataPath, JSON.stringify([], null, 2));
  }
}

function getHistory() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(list) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(list, null, 2));
}

// Ajoute une nouvelle entrée à l'historique lors d'un &bl / &blsys.
function addHistoryEntry(userId, data = {}) {
  const list = getHistory();
  list.push({
    id: userId,
    reason: data.reason ?? null,
    addedBy: data.addedBy ?? null,
    addedByUsername: data.addedByUsername ?? null,
    addedByDisplayName: data.addedByDisplayName ?? null,
    addedAt: data.addedAt ?? Date.now(),
    type: data.type ?? null, // "system" ou null (classique)
    removedAt: null,
    removedBy: null,
    removedByUsername: null,
  });
  saveHistory(list);
  return list;
}

// Marque comme "retirée" l'entrée active (removedAt === null) la plus
// récente d'un utilisateur, lors d'un &unbl. Ne supprime jamais l'entrée.
function closeHistoryEntry(userId, data = {}) {
  const list = getHistory();
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].id === userId && list[i].removedAt === null) {
      list[i].removedAt = data.removedAt ?? Date.now();
      list[i].removedBy = data.removedBy ?? null;
      list[i].removedByUsername = data.removedByUsername ?? null;
      break;
    }
  }
  saveHistory(list);
  return list;
}

// Retourne l'historique d'un utilisateur, du plus récent au plus ancien.
function getUserHistory(userId) {
  return getHistory()
    .filter((entry) => entry.id === userId)
    .sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0));
}

// Supprime définitivement tout l'historique d'un utilisateur précis.
// Utilisé par &clearinfo.
function clearUserHistory(userId) {
  const list = getHistory().filter((entry) => entry.id !== userId);
  saveHistory(list);
  return list;
}

// Supprime définitivement tout l'historique de TOUT LE MONDE.
// Utilisé par &clearallinfo.
function clearAllHistory() {
  saveHistory([]);
  return [];
}

module.exports = {
  getHistory,
  addHistoryEntry,
  closeHistoryEntry,
  getUserHistory,
  clearUserHistory,
  clearAllHistory,
};