// src/utils/configManager.js
// Config diverse du bot (actuellement : l'image affichée dans &help),
// persistée dans src/data/config.json. Modifiable via &helpimage
// (réservée au System+). Si aucune image n'est configurée via la commande,
// on retombe sur HELP_IMAGE_URL défini dans .env.

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");
const dataPath = path.join(dataDir, "config.json");

function ensureFile() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataPath)) {
    fs.writeFileSync(dataPath, JSON.stringify({}, null, 2));
  }
}

function getConfig() {
  ensureFile();
  try {
    const raw = fs.readFileSync(dataPath, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveConfig(obj) {
  ensureFile();
  fs.writeFileSync(dataPath, JSON.stringify(obj, null, 2));
}

function getHelpImage() {
  const config = getConfig();
  return config.helpImage || process.env.HELP_IMAGE_URL || null;
}

function setHelpImage(url) {
  const config = getConfig();
  config.helpImage = url;
  saveConfig(config);
  return url;
}

function clearHelpImage() {
  const config = getConfig();
  delete config.helpImage;
  saveConfig(config);
  return null;
}

module.exports = {
  getConfig,
  getHelpImage,
  setHelpImage,
  clearHelpImage,
};