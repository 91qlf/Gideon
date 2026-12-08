// src/utils/systemsManager.js
// Gère la liste "systems.json" (utilisée par la commande &sys pour affichage
// et gestion), mais le statut réel "System+" (permissions sur les commandes)
// est désormais réservé strictement aux ID listés dans OWNER_ID (.env).
//
// OWNER_ID accepte un ou plusieurs ID, séparés par des virgules :
//   OWNER_ID=111111111111111111
//   OWNER_ID=111111111111111111,222222222222222222

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "systems.json");

// Liste des ID System+ lus depuis OWNER_ID (virgules et/ou espaces acceptés
// comme séparateurs, entrées vides ignorées). Relu à chaque appel pour
// rester cohérent avec process.env.
function getOwnerIds() {
  return (process.env.OWNER_ID || "")
    .split(/[\s,]+/)
    .map((id) => id.trim())
    .filter(Boolean);
}

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(dataPath, JSON.stringify(getOwnerIds(), null, 2));
  }
}

function getSystems() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSystems(list) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(list, null, 2));
}

function addSystem(userId) {
  const list = getSystems();
  if (!list.includes(userId)) {
    list.push(userId);
    saveSystems(list);
  }
  return list;
}

function removeSystem(userId) {
  const list = getSystems().filter((id) => id !== userId);
  saveSystems(list);
  return list;
}

// Vide entièrement la liste des Systems.
function clearSystems() {
  saveSystems([]);
  return [];
}

// System+ = strictement les ID listés dans OWNER_ID (.env).
// La liste systems.json (getSystems/addSystem/removeSystem/clearSystems) ne
// confère plus aucune permission, elle sert uniquement à l'affichage/gestion
// via la commande &sys.
function isSystem(userId) {
  return getOwnerIds().includes(userId);
}

module.exports = {
  getOwnerIds,
  getSystems,
  addSystem,
  removeSystem,
  clearSystems,
  isSystem,
};