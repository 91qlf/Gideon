// src/utils/blacklistManager.js
// Gère la liste des utilisateurs "Blacklist".
//
// Comportement attendu (implémenté via cette liste + src/commands/blacklist.js
// + src/events/guildMemberAdd.js) :
// - Quand un utilisateur est ajouté à la Blacklist, le bot le bannit de tous
//   les serveurs où il est présent et où il a la permission de bannir.
// - Si l'utilisateur est débanni manuellement d'un serveur mais n'est PAS
//   retiré de la Blacklist, le bot le rebannit automatiquement dès qu'il
//   rejoint ce serveur, et ce jusqu'à ce qu'il soit déblacklist.
// - Retirer quelqu'un de la Blacklist ne le débannit pas automatiquement des
//   serveurs où il est déjà banni (à faire manuellement).

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "blacklist.json");

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(dataPath, JSON.stringify([], null, 2));
  }
}

// Chaque entrée est un objet { id, reason }. Migration automatique si le
// fichier contient encore l'ancien format (liste de simples strings).
function getBlacklist() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((entry) =>
      typeof entry === "string" ? { id: entry, reason: null } : entry
    );
  } catch {
    return [];
  }
}

function saveBlacklist(list) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(list, null, 2));
}

function addBlacklist(userId, data = {}) {
  const list = getBlacklist();
  if (!list.some((entry) => entry.id === userId)) {
    list.push({
      id: userId,
      reason: data.reason ?? null,
      addedBy: data.addedBy ?? null,
      addedByUsername: data.addedByUsername ?? null,
      addedByDisplayName: data.addedByDisplayName ?? null,
      addedAt: data.addedAt ?? Date.now(),
      // "system" = blacklist ajoutée via &blsys (retrait restreint à l'auteur),
      // undefined/autre = blacklist classique (via &bl).
      type: data.type ?? null,
    });
    saveBlacklist(list);
  }
  return list;
}

function removeBlacklist(userId) {
  const list = getBlacklist().filter((entry) => entry.id !== userId);
  saveBlacklist(list);
  return list;
}

// Vide entièrement la liste des Blacklist (ne débannit personne).
function clearBlacklist() {
  saveBlacklist([]);
  return [];
}

// Vide uniquement les blacklists classiques (type !== "system"), en
// conservant les blacklists système. Utilisé par &clearblacklist.
function clearClassicBlacklist() {
  const list = getBlacklist().filter((entry) => entry.type === "system");
  saveBlacklist(list);
  return list;
}

function isBlacklisted(userId) {
  return getBlacklist().some((entry) => entry.id === userId);
}

function getBlacklistEntry(userId) {
  return getBlacklist().find((e) => e.id === userId) || null;
}

function getBlacklistReason(userId) {
  const entry = getBlacklistEntry(userId);
  return entry ? entry.reason : null;
}

module.exports = {
  getBlacklist,
  addBlacklist,
  removeBlacklist,
  clearBlacklist,
  clearClassicBlacklist,
  isBlacklisted,
  getBlacklistEntry,
  getBlacklistReason,
};