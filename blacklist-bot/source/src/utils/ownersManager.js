// src/utils/ownersManager.js
// Gère la liste des utilisateurs "Owners", assignée par les Systems.
// Contrairement aux Systems, il n'y a pas de seed automatique via .env :
// la liste des Owners démarre vide et n'est peuplée que par les Systems.

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "owners.json");

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(dataPath, JSON.stringify([], null, 2));
  }
}

function getOwners() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOwners(list) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(list, null, 2));
}

function addOwner(userId) {
  const list = getOwners();
  if (!list.includes(userId)) {
    list.push(userId);
    saveOwners(list);
  }
  return list;
}

function removeOwner(userId) {
  const list = getOwners().filter((id) => id !== userId);
  saveOwners(list);
  return list;
}

// Vide entièrement la liste des Owners.
function clearOwners() {
  saveOwners([]);
  return [];
}

function isOwner(userId) {
  return getOwners().includes(userId);
}

module.exports = {
  getOwners,
  addOwner,
  removeOwner,
  clearOwners,
  isOwner,
};