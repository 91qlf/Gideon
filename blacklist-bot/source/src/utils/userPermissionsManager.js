// src/utils/userPermissionsManager.js
// Gère les permissions individuelles accordées via &setperm : un utilisateur
// précis peut se voir accorder l'accès à une commande précise, peu importe
// son niveau (Whitelist / Owner / System / System+). Persisté dans
// src/data/userPermissions.json, au format { "<commande>": ["<userId>", ...] }.
//
// Ces overrides sont INDÉPENDANTS des niveaux par commande gérés par
// &change (src/utils/permissionsManager.js) : les deux mécanismes sont
// cumulatifs (accès si niveau suffisant OU permission individuelle) — voir
// hasCommandAccess() dans permissionsManager.js.

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "userPermissions.json");

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(dataPath, JSON.stringify({}, null, 2));
  }
}

function getAll() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function saveAll(obj) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(obj, null, 2));
}

function getUsersForCommand(commandName) {
  const all = getAll();
  return Array.isArray(all[commandName]) ? all[commandName] : [];
}

function hasUserPermission(commandName, userId) {
  return getUsersForCommand(commandName).includes(userId);
}

// Ajoute la permission (ne fait rien si déjà présente).
function grantUserPermission(commandName, userId) {
  const all = getAll();
  const list = Array.isArray(all[commandName]) ? all[commandName] : [];
  if (!list.includes(userId)) {
    list.push(userId);
    all[commandName] = list;
    saveAll(all);
  }
  return list;
}

// Retire la permission (nettoie la clé si la liste devient vide).
function revokeUserPermission(commandName, userId) {
  const all = getAll();
  const list = (Array.isArray(all[commandName]) ? all[commandName] : []).filter(
    (id) => id !== userId
  );
  if (list.length) {
    all[commandName] = list;
  } else {
    delete all[commandName];
  }
  saveAll(all);
  return list;
}

// Retire TOUTES les permissions individuelles pour un utilisateur donné
// (toutes commandes confondues). Utile si besoin ponctuel, non branché sur
// une commande pour le moment.
function revokeAllForUser(userId) {
  const all = getAll();
  for (const commandName of Object.keys(all)) {
    all[commandName] = all[commandName].filter((id) => id !== userId);
    if (!all[commandName].length) delete all[commandName];
  }
  saveAll(all);
  return all;
}

module.exports = {
  getAll,
  getUsersForCommand,
  hasUserPermission,
  grantUserPermission,
  revokeUserPermission,
  revokeAllForUser,
};