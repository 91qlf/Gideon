// src/utils/whitelistManager.js
// Gère la liste des utilisateurs "Whitelist", assignée par les Systems et les Owners.
// Démarre vide, pas de seed automatique.

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "whitelist.json");

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(dataPath, JSON.stringify([], null, 2));
  }
}

function getWhitelist() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWhitelist(list) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(list, null, 2));
}

function addWhitelist(userId) {
  const list = getWhitelist();
  if (!list.includes(userId)) {
    list.push(userId);
    saveWhitelist(list);
  }
  return list;
}

function removeWhitelist(userId) {
  const list = getWhitelist().filter((id) => id !== userId);
  saveWhitelist(list);
  return list;
}

// Vide entièrement la liste des Whitelist.
function clearWhitelist() {
  saveWhitelist([]);
  return [];
}

function isWhitelisted(userId) {
  return getWhitelist().includes(userId);
}

module.exports = {
  getWhitelist,
  addWhitelist,
  removeWhitelist,
  clearWhitelist,
  isWhitelisted,
};