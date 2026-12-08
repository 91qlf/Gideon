// src/utils/permissionsManager.js
// Gère les overrides de permissions par commande (via &change), persistées
// dans src/data/permissions.json. &permreset vide ce fichier pour revenir
// aux niveaux par défaut listés ci-dessous (ceux d'origine du bot).

const fs = require("fs");
const path = require("path");
const { LEVELS, hasLevel } = require("./permissionLevels");
const { hasUserPermission } = require("./userPermissionsManager");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "permissions.json");

// Niveau minimum requis par défaut pour chaque commande (= comportement
// d'origine du bot, avant toute utilisation de &change).
const DEFAULT_LEVELS = {
  help: LEVELS.whitelist,
  bl: LEVELS.owner,
  blsys: LEVELS.system,
  unbl: LEVELS.owner,
  blinfo: LEVELS.whitelist,
  info: LEVELS.whitelist,
  mybl: LEVELS.owner,
  blstats: LEVELS.system,
  clearblacklist: LEVELS.systemplus,
  clearinfo: LEVELS.systemplus,
  wl: LEVELS.owner,
  clearwl: LEVELS.systemplus,
  owner: LEVELS.systemplus,
  clearowner: LEVELS.systemplus,
  sys: LEVELS.systemplus,
  clearsys: LEVELS.systemplus,
  stopbl: LEVELS.systemplus,
};

// Commandes jamais modifiables via &change (sécurité : évite de se
// retrouver enfermé dehors du bot en s'auto-retirant l'accès à &change /
// &permreset elles-mêmes).
const LOCKED_COMMANDS = new Set(["change", "permreset", "setperm"]);

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(dataPath, JSON.stringify({}, null, 2));
  }
}

function getOverrides() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveOverrides(obj) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(obj, null, 2));
}

// Niveau requis actuel pour une commande : override si présent, sinon
// valeur par défaut.
function getRequiredLevel(commandName) {
  const overrides = getOverrides();
  if (Object.prototype.hasOwnProperty.call(overrides, commandName)) {
    return overrides[commandName];
  }
  return DEFAULT_LEVELS[commandName] ?? LEVELS.systemplus;
}

// Définit un override de niveau pour une commande (&change). Retourne false
// si la commande est verrouillée ou inconnue.
function setOverride(commandName, level) {
  if (LOCKED_COMMANDS.has(commandName)) return false;
  if (!(commandName in DEFAULT_LEVELS)) return false;
  const overrides = getOverrides();
  overrides[commandName] = level;
  saveOverrides(overrides);
  return true;
}

// Remet TOUTES les commandes à leur niveau par défaut (&permreset).
function resetOverrides() {
  saveOverrides({});
  return true;
}

// Accès accordé si SOIT le niveau de l'utilisateur suffit (éventuellement
// modifié via &change), SOIT une permission individuelle lui a été
// accordée via &setperm (voir userPermissionsManager.js).
function hasCommandAccess(commandName, userId) {
  return (
    hasLevel(userId, getRequiredLevel(commandName)) ||
    hasUserPermission(commandName, userId)
  );
}

module.exports = {
  DEFAULT_LEVELS,
  LOCKED_COMMANDS,
  getOverrides,
  getRequiredLevel,
  setOverride,
  resetOverrides,
  hasCommandAccess,
};