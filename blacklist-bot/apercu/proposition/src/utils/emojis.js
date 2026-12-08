// src/utils/emojis.js
// Emojis custom du bot (icônes blanches au trait, style « Looks »).
//
// Ce sont des emojis d'APPLICATION (Developer Portal > ton application >
// Emojis) : le bot peut les utiliser sur tous les serveurs, sans dépendre
// d'un serveur en particulier.
//
// Au démarrage (event ready), loadEmojis() :
//   1. récupère les emojis déjà présents dans l'application ;
//   2. importe automatiquement ceux qui manquent depuis assets/emojis/<nom>.png ;
//   3. garde en mémoire chaque emoji par son nom.
// Si un emoji est introuvable, emoji() renvoie "" : le bot fonctionne
// exactement pareil, simplement sans l'icône.

const fs = require("fs");
const path = require("path");
const logger = require("./logger");

const ASSETS_DIR = path.join(__dirname, "..", "..", "assets", "emojis");

// Noms attendus = noms des fichiers PNG = noms des emojis dans Discord.
const EMOJI_NAMES = [
  // Une icône par commande
  "help", "bl", "blsys", "unbl", "blinfo", "info", "mybl", "blstats", "stopbl",
  "clearblacklist", "clearinfo", "wl", "clearwl", "owner", "clearowner",
  "sys", "clearsys", "change", "permreset", "setperm", "helpimage",
  // Interface : pagination, confirmation, erreurs, recherche, menu
  "ui_prev", "ui_next", "ui_check", "ui_cross", "ui_error", "ui_search", "ui_home",
];

const cache = new Map(); // nom -> { id, name, animated }

function remember(e) {
  cache.set(e.name, { id: e.id, name: e.name, animated: Boolean(e.animated) });
}

/**
 * @param {import("discord.js").Client} client
 */
async function loadEmojis(client) {
  let existing;
  try {
    existing = await client.application.emojis.fetch();
  } catch (err) {
    logger.warn(`Impossible de récupérer les emojis de l'application : ${err.message}`, "EMOJIS");
    return;
  }

  for (const e of existing.values()) {
    if (EMOJI_NAMES.includes(e.name)) remember(e);
  }

  let created = 0;
  for (const name of EMOJI_NAMES) {
    if (cache.has(name)) continue;
    const file = path.join(ASSETS_DIR, `${name}.png`);
    if (!fs.existsSync(file)) continue;
    try {
      remember(await client.application.emojis.create({ attachment: file, name }));
      created++;
    } catch (err) {
      logger.warn(`Emoji "${name}" non importé : ${err.message}`, "EMOJIS");
    }
  }

  if (created) logger.success(`${created} emoji(s) importé(s) dans l'application.`, "EMOJIS");
  logger.success(`${cache.size}/${EMOJI_NAMES.length} emojis prêts.`, "EMOJIS");
}

// "<:nom:id>" à mettre dans un texte, ou "" si l'emoji n'existe pas (encore).
function emoji(name) {
  const e = cache.get(name);
  return e ? `<${e.animated ? "a" : ""}:${e.name}:${e.id}>` : "";
}

// { id, name, animated } pour un bouton ou un menu, ou null.
function emojiData(name) {
  return cache.get(name) || null;
}

module.exports = { EMOJI_NAMES, loadEmojis, emoji, emojiData };
