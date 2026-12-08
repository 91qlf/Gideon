// src/utils/permissionLevels.js
// Définit les 4 niveaux d'accès du bot et calcule le niveau d'un utilisateur.
// Un niveau donne accès à tout ce qui est en dessous
// (System+ > System > Owner > Whitelist).

const { isSystem, getSystems } = require("./systemsManager");
const { isOwner } = require("./ownersManager");
const { isWhitelisted } = require("./whitelistManager");

const LEVELS = {
  whitelist: 1,
  owner: 2,
  system: 3,
  systemplus: 4,
};

const LEVEL_LABELS = {
  1: "Whitelist",
  2: "Owner",
  3: "System",
  4: "System+",
};

const LEVEL_ALIASES = {
  wl: "whitelist",
  whitelist: "whitelist",
  owner: "owner",
  own: "owner",
  sys: "system",
  system: "system",
  "system+": "systemplus",
  "sys+": "systemplus",
  systemplus: "systemplus",
};

// Convertit une chaîne saisie par l'utilisateur (wl, owner, sys, system+...)
// en valeur numérique de niveau. Retourne null si invalide.
function parseLevel(input) {
  if (!input) return null;
  const key = LEVEL_ALIASES[input.toLowerCase()];
  return key ? LEVELS[key] : null;
}

function levelLabel(level) {
  return LEVEL_LABELS[level] || "Inconnu";
}

// Niveau réel d'un utilisateur, calculé à partir des listes existantes
// (whitelist.json, owners.json, systems.json, OWNER_ID).
function getUserLevel(userId) {
  if (isSystem(userId)) return LEVELS.systemplus;
  if (getSystems().includes(userId)) return LEVELS.system;
  if (isOwner(userId)) return LEVELS.owner;
  if (isWhitelisted(userId)) return LEVELS.whitelist;
  return 0;
}

function hasLevel(userId, requiredLevel) {
  return getUserLevel(userId) >= requiredLevel;
}

module.exports = {
  LEVELS,
  LEVEL_LABELS,
  parseLevel,
  levelLabel,
  getUserLevel,
  hasLevel,
};