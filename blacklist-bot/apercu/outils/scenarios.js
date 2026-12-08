// blacklist-bot/apercu/outils/scenarios.js
// Données FICTIVES (pseudos, ID, serveurs inventés) + liste des scénarios
// joués par le simulateur : chaque commande, avec ses différents cas
// (succès, refus, pagination, confirmation, délai expiré…).

"use strict";

// 8 décembre 2026, 10:11 (heure de Paris)
const NOW = Date.UTC(2026, 11, 8, 9, 11, 0);
const MIN = 60 * 1000;
const H = 60 * MIN;
const D = 24 * H;

const id = (n) => String(100000000000000000n + BigInt(n));

// ------------------------------------------------------------------
// Personnes
// ------------------------------------------------------------------

const PEOPLE = [
  // Staff
  { key: "nova", n: 1, username: "nova", globalName: "Nova", note: "System+ (OWNER_ID)" },
  { key: "atlas", n: 2, username: "atlas", globalName: "Atlas", note: "System" },
  { key: "iris", n: 3, username: "iris", globalName: "Iris", note: "Owner" },
  { key: "milo", n: 4, username: "milo", globalName: "Milo", note: "Whitelist" },
  { key: "theo", n: 5, username: "theo", globalName: "Théo", note: "Owner" },
  { key: "lyra", n: 6, username: "lyra", globalName: "Lyra", note: "Whitelist" },
  { key: "kenji", n: 7, username: "kenji", globalName: "Kenji", note: "Whitelist" },
  { key: "sacha", n: 8, username: "sacha", globalName: "Sacha", note: "Whitelist" },
  // Autres
  { key: "zephyr", n: 50, username: "zephyr.exe", globalName: "Zephyr", note: "membre" },
  { key: "sentinel", n: 99, username: "sentinel", globalName: "Sentinel", bot: true, note: "bot" },
];

// [pseudo, raison, ajouté par, il y a (ms), type]
const BLACKLIST = [
  ["vex", "Raid sur le serveur avec plusieurs comptes", "iris", 3 * H],
  ["kaio", "Spam de liens d'invitation en MP", "iris", 9 * H],
  ["nyx", "Doxxing d'un membre du staff", "atlas", 20 * H, "system"],
  ["drako", "Multi-compte pour contourner un ban", "theo", 30 * H],
  ["lumen", "Arnaque à la fausse boutique Nitro", "iris", 2 * D + 4 * H],
  ["orion", "Partage de contenu choquant", "nova", 2 * D + 14 * H],
  ["pixel", "Raid vocal (soundboard et cris)", "atlas", 3 * D + 2 * H],
  ["rafale", "Publicité non autorisée en MP", "theo", 4 * D + 5 * H],
  ["sombre", "Harcèlement en messages privés", "iris", 5 * D + H],
  ["tox", "Tentative de phishing (faux lien de connexion)", "atlas", 6 * D + 3 * H, "system"],
  ["vortex", "Usurpation d'identité du staff", "nova", 8 * D],
  ["yuki", "Raid de réactions sur les annonces", "iris", 9 * D + 6 * H],
  ["zed", "Menaces envers un membre", "theo", 10 * D + 2 * H],
  ["axel", "Spam de mentions massives", "iris", 11 * D + 8 * H],
  ["blaze", "Self-bot détecté", "atlas", 12 * D + 3 * H],
  ["cipher", "Contournement de mute", "nova", 13 * D + 9 * H],
  ["dusk", "Vente de comptes", "theo", 15 * D + 4 * H],
  ["echo", "Raid sur le salon général", "iris", 17 * D + 7 * H],
  ["flux", "Propos discriminatoires", "nova", 19 * D + 2 * H],
  ["glitch", "Partage de fichiers malveillants", "atlas", 21 * D + 5 * H],
  ["havoc", "Flood dans plusieurs salons", "theo", 24 * D + H],
  ["ivy", "Compte compromis (liens frauduleux)", "iris", 27 * D + 6 * H],
  ["jinx", "Insultes répétées envers le staff", "nova", 30 * D + 3 * H],
];

BLACKLIST.forEach(([name], i) => {
  PEOPLE.push({
    key: name,
    n: 101 + i,
    username: name,
    globalName: name[0].toUpperCase() + name.slice(1),
    note: "blacklist",
  });
});

// Anciennes blacklists déjà retirées (historique &info / &blstats)
// [pseudo, raison, ajouté par, il y a, retiré par, retiré il y a]
const PAST = [
  ["vex", "Spam dans le salon général", "theo", 62 * D, "iris", 60 * D],
  ["vex", "Insultes en vocal", "iris", 48 * D, "atlas", 45 * D],
  ["vex", "Raid sur le serveur", "atlas", 33 * D, "nova", 31 * D],
  ["vex", "Pub en messages privés", "iris", 22 * D, "theo", 21 * D],
  ["vex", "Contournement de ban", "nova", 12 * D, "nova", 6 * D],
  ["nox", "Spam de stickers", "theo", 40 * D, "iris", 39 * D],
  ["ryu", "Pseudo inapproprié", "iris", 35 * D, "iris", 34 * D],
  ["kali", "Flood d'emojis", "atlas", 26 * D, "atlas", 25 * D],
  ["omen", "Lien suspect", "theo", 16 * D, "nova", 14 * D],
];
["nox", "ryu", "kali", "omen"].forEach((name, i) => {
  PEOPLE.push({ key: name, n: 130 + i, username: name, globalName: name[0].toUpperCase() + name.slice(1), note: "ancien" });
});

const USERS = PEOPLE.map((p) => ({ ...p, id: id(p.n) }));
const U = Object.fromEntries(USERS.map((u) => [u.key, u]));

const BOT = { key: "bot", id: id(900), username: "Blacklist", globalName: "Blacklist", bot: true };

const GUILDS = [
  { id: "200000000000000001", name: "Serveur principal", canBan: true },
  { id: "200000000000000002", name: "Serveur staff", canBan: true },
  { id: "200000000000000003", name: "Serveur events", canBan: false },
];

const CHANNELS = [
  { id: "300000000000000001", name: "commandes" },
  { id: "300000000000000002", name: "logs-blacklist" },
];

const ROLES = [
  { id: "400000000000000001", name: "Modération", color: "#f0b232" },
  { id: "400000000000000002", name: "Staff", color: "#5ba4f5" },
];

const EMOJI_NAMES = [
  "help", "bl", "blsys", "unbl", "blinfo", "info", "mybl", "blstats", "stopbl",
  "clearblacklist", "clearinfo", "wl", "clearwl", "owner", "clearowner",
  "sys", "clearsys", "change", "permreset", "setperm", "helpimage",
  "ui_prev", "ui_next", "ui_check", "ui_cross", "ui_error", "ui_search", "ui_home",
];

const HELP_IMAGE = "https://example.com/banniere-help.png";

// ------------------------------------------------------------------
// Fichiers de données de départ (src/data/*.json)
// ------------------------------------------------------------------

function entry(name, reason, by, ago, type) {
  return {
    id: U[name].id,
    reason,
    addedBy: U[by].id,
    addedByUsername: U[by].username,
    addedByDisplayName: U[by].globalName,
    addedAt: NOW - ago,
    type: type || null,
  };
}

function baseData() {
  const blacklist = BLACKLIST.map(([name, reason, by, ago, type]) => entry(name, reason, by, ago, type));
  const history = [
    ...PAST.map(([name, reason, by, ago, rBy, rAgo]) => ({
      ...entry(name, reason, by, ago),
      removedAt: NOW - rAgo,
      removedBy: U[rBy].id,
      removedByUsername: U[rBy].username,
    })),
    ...blacklist.map((e) => ({ ...e, removedAt: null, removedBy: null, removedByUsername: null })),
  ].sort((a, b) => a.addedAt - b.addedAt);

  return {
    "blacklist.json": blacklist,
    "blacklistHistory.json": history,
    "whitelist.json": [U.milo.id, U.lyra.id, U.kenji.id, U.sacha.id],
    "owners.json": [U.iris.id, U.theo.id],
    "systems.json": [U.atlas.id],
    "stopbl.json": { until: null, setBy: null, setAt: null },
    "config.json": {},
    "permissions.json": {},
    "userPermissions.json": {},
  };
}

const ENV = {
  OWNER_ID: U.nova.id,
  PREFIX: "&",
  BLACKLIST_LOG_CHANNEL_ID: CHANNELS[1].id,
  BLACKLIST_LOG_ROLE_1: ROLES[0].id,
  BLACKLIST_LOG_ROLE_2: ROLES[1].id,
};

const fixture = {
  now: NOW,
  prefix: "&",
  users: USERS,
  bot: BOT,
  guilds: GUILDS.map((g) => ({
    ...g,
    bans: g.canBan ? BLACKLIST.map(([name]) => U[name].id) : [],
  })),
  channels: CHANNELS,
  roles: ROLES,
  env: ENV,
  envKeys: [...Object.keys(ENV), "HELP_IMAGE_URL", "BL_RATE_LIMIT_MAX"],
  emojiId: (name) => String(1450000000000000000n + BigInt(EMOJI_NAMES.indexOf(name) + 1)),
  data(scenario) {
    const d = baseData();
    if (scenario.data) scenario.data(d);
    return d;
  },
};

// ------------------------------------------------------------------
// Scénarios
// ------------------------------------------------------------------

const m = (key) => `<@${U[key].id}>`;

// Remplit le compteur &bl d'une personne (5 ajouts dans l'heure).
function fillRateLimit(ctx, key, firstAgo) {
  const { clock } = require("./simulateur");
  const limiter = ctx.botRequire("src/utils/rateLimiter.js");
  const saved = clock.now;
  for (let i = 0; i < 5; i++) {
    clock.now = NOW - firstAgo + i * 4 * MIN;
    limiter.record(`bl:${U[key].id}`, H);
  }
  clock.now = saved;
}

const stopblActive = (d) => {
  d["stopbl.json"] = { until: NOW + 2 * H, setBy: U.nova.id, setAt: NOW - 10 * MIN };
};

const SCENARIOS = [
  // ---------------- &help ----------------
  {
    id: "help-systemplus",
    command: "help",
    title: "Help · System+",
    description: "Ce que voit le System+ : toutes les commandes, rangées par catégorie.",
    steps: [{ say: "&help", as: "nova" }],
  },
  {
    id: "help-whitelist",
    command: "help",
    title: "Help · Whitelist",
    description: "Même commande tapée par un membre Whitelist : seules ses commandes apparaissent.",
    steps: [{ say: "&help", as: "milo" }],
  },
  {
    id: "help-image",
    command: "help",
    title: "Help avec une image",
    description: "Avec une image configurée via &helpimage : elle reste tout en haut.",
    data: (d) => {
      d["config.json"] = { helpImage: HELP_IMAGE };
    },
    steps: [{ say: "&help", as: "iris" }],
  },
  {
    id: "help-menu",
    command: "help",
    build: "variante",
    title: "Variante : help avec menu (façon Looks)",
    description:
      "Variante optionnelle : un accueil avec les catégories, puis un menu déroulant pour ouvrir chaque catégorie (comme le help de Looks).",
    steps: [
      { say: "&help", as: "nova", caption: "Accueil (menu ouvert pour montrer les choix)", openMenu: true },
      { select: { id: "help_menu", values: ["blacklist"] }, as: "nova", caption: "Catégorie « Blacklist » choisie dans le menu" },
      { select: { id: "help_menu", values: ["config"] }, as: "nova", caption: "Catégorie « Configuration »" },
    ],
  },

  // ---------------- &bl ----------------
  {
    id: "bl-liste",
    command: "bl",
    title: "Liste de la blacklist",
    description: "&bl sans cible : liste paginée (10 par page), boutons ‹ › gris.",
    steps: [
      { say: "&bl", as: "iris", caption: "Page 1" },
      { click: "blacklist_next_0", as: "milo", caption: "Quelqu'un d'autre clique sur les boutons" },
      { click: "blacklist_next_0", as: "iris", caption: "Après un clic sur ›" },
      { end: "time", caption: "Après 2 minutes : boutons désactivés" },
    ],
  },
  {
    id: "bl-ajout",
    command: "bl",
    title: "Ajout à la blacklist",
    description: "Ajout réussi, et le log envoyé dans le salon de logs (avec les rôles mentionnés au-dessus).",
    steps: [{ say: `&bl ${m("zephyr")} Raid sur le serveur avec trois comptes`, as: "iris" }],
  },
  {
    id: "bl-recherche",
    command: "bl",
    title: "Recherche dans la blacklist",
    description: "&bl search <mot-clé> : filtre par raison, affichage détaillé.",
    steps: [
      { say: "&bl search raid", as: "iris", caption: "Résultats" },
      { say: "&bl search arnaque crypto", as: "iris", caption: "Aucun résultat" },
      { say: "&bl search", as: "iris", caption: "Sans mot-clé" },
    ],
  },
  {
    id: "bl-refus",
    command: "bl",
    title: "Refus de &bl",
    description: "Les différents cas où l'ajout est refusé (même logique qu'avant, nouveau style).",
    steps: [
      { say: `&bl ${m("iris")} test`, as: "iris", caption: "Se blacklist soi-même" },
      { say: `&bl ${m("milo")} test`, as: "iris", caption: "Cible du staff (seul le System+ peut)" },
      { say: `&bl ${m("nova")} test`, as: "iris", caption: "Cible System+" },
      { say: `&bl ${m("sentinel")} test`, as: "iris", caption: "Cible = un bot" },
      { say: `&bl ${m("vex")} récidive`, as: "iris", caption: "Déjà blacklist" },
    ],
  },
  {
    id: "bl-blocages",
    command: "bl",
    title: "&bl bloqué (stopbl / limite par heure)",
    description: "Ajout bloqué par &stopbl, et limite de 5 &bl par heure atteinte.",
    data: stopblActive,
    steps: [
      { say: `&bl ${m("zephyr")} spam`, as: "iris", caption: "Pendant un &stopbl" },
      {
        before: (ctx) => {
          ctx.botRequire("src/utils/stopblManager.js").clearStopBl();
          fillRateLimit(ctx, "theo", 40 * MIN);
        },
        say: `&bl ${m("zephyr")} spam`,
        as: "theo",
        caption: "Limite de 5 ajouts par heure atteinte",
      },
    ],
  },

  // ---------------- &blsys ----------------
  {
    id: "blsys",
    command: "blsys",
    title: "Blacklist système",
    description: "Ajout en blacklist Système (+ log), et rappel d'utilisation sans cible.",
    steps: [
      { say: `&blsys ${m("zephyr")} Doxxing d'un membre du staff`, as: "atlas", caption: "Ajout réussi + log" },
      { say: "&blsys", as: "atlas", caption: "Sans cible" },
    ],
  },

  // ---------------- &unbl ----------------
  {
    id: "unbl",
    command: "unbl",
    title: "Unblacklist",
    description: "Retrait réussi, retrait refusé (blacklist Système d'un autre), cible absente.",
    steps: [
      { say: `&unbl ${m("kaio")}`, as: "iris", caption: "Retrait réussi" },
      { say: `&unbl ${m("nyx")}`, as: "iris", caption: "Blacklist Système ajoutée par quelqu'un d'autre" },
      { say: `&unbl ${m("zephyr")}`, as: "iris", caption: "Pas dans la blacklist" },
    ],
  },

  // ---------------- &blinfo ----------------
  {
    id: "blinfo",
    command: "blinfo",
    title: "Fiche blacklist",
    description: "Fiche d'une personne blacklist (avec son avatar), et les erreurs.",
    steps: [
      { say: `&blinfo ${m("tox")}`, as: "milo", caption: "Blacklist Système" },
      { say: `&blinfo ${m("vex")}`, as: "milo", caption: "Blacklist classique" },
      { say: `&blinfo ${m("zephyr")}`, as: "milo", caption: "Pas dans la blacklist" },
      { say: "&blinfo", as: "milo", caption: "Sans cible" },
    ],
  },

  // ---------------- &info ----------------
  {
    id: "info",
    command: "info",
    title: "Historique",
    description: "Historique complet d'une personne (5 par page).",
    steps: [
      { say: `&info ${m("vex")}`, as: "milo", caption: "Page 1" },
      { click: "info_next_0", as: "milo", caption: "Page 2" },
      { say: `&info ${m("zephyr")}`, as: "milo", caption: "Aucun historique" },
    ],
  },

  // ---------------- &mybl ----------------
  {
    id: "mybl",
    command: "mybl",
    title: "Mes blacklists",
    description: "Les blacklists actives ajoutées par la personne qui tape la commande.",
    steps: [
      { say: "&mybl", as: "iris", caption: "Owner avec 8 ajouts" },
      { say: "&mybl", as: "nova", caption: "System+" },
    ],
  },

  // ---------------- &blstats ----------------
  {
    id: "blstats",
    command: "blstats",
    title: "Statistiques",
    description: "Statistiques globales de la blacklist.",
    steps: [{ say: "&blstats", as: "atlas" }],
  },

  // ---------------- &stopbl ----------------
  {
    id: "stopbl",
    command: "stopbl",
    title: "Blocage temporaire",
    description: "État, activation, état pendant le blocage, désactivation, durée invalide.",
    steps: [
      { say: "&stopbl", as: "nova", caption: "Aucun blocage" },
      { say: "&stopbl 2h", as: "nova", caption: "Activation pour 2 heures" },
      { say: "&stopbl", as: "nova", caption: "État pendant le blocage" },
      { say: "&stopbl off", as: "nova", caption: "Désactivation" },
      { say: "&stopbl demain", as: "nova", caption: "Durée invalide" },
    ],
  },

  // ---------------- &clearblacklist ----------------
  {
    id: "clearblacklist",
    command: "clearblacklist",
    title: "Vider la blacklist classique",
    description: "Confirmation (bouton rouge = irréversible) puis résultat.",
    steps: [
      { say: "&clearbl", as: "nova", caption: "Demande de confirmation" },
      { click: "clearblacklist_confirm", as: "nova", caption: "Après « Confirmer »" },
    ],
  },
  {
    id: "clearblacklist-autres",
    command: "clearblacklist",
    title: "Vider la blacklist · annulation et délai",
    description: "Les deux autres issues possibles de la confirmation.",
    steps: [
      { say: "&clearbl", as: "nova", hidden: true },
      { click: "clearblacklist_cancel", as: "nova", caption: "Après « Annuler »" },
      { say: "&clearbl", as: "nova", hidden: true },
      { end: "time", caption: "Sans réponse pendant 30 secondes" },
    ],
  },

  // ---------------- &clearinfo ----------------
  {
    id: "clearinfo",
    command: "clearinfo",
    title: "Vider l'historique",
    description: "Pour une personne, ou pour tout le monde (all).",
    steps: [
      { say: `&clearinfo ${m("vex")}`, as: "nova", caption: "Une personne : confirmation" },
      { click: "clearinfo_confirm", as: "nova", caption: "Après « Confirmer »" },
      { say: "&clearinfo all", as: "nova", caption: "Tout le monde : confirmation" },
      { click: "clearinfo_all_cancel", as: "nova", caption: "Après « Annuler »" },
      { say: "&clearinfo", as: "nova", caption: "Sans cible" },
    ],
  },

  // ---------------- &wl / &owner / &sys ----------------
  {
    id: "wl",
    command: "wl",
    title: "Whitelist",
    description: "Liste, ajout, retrait.",
    steps: [
      { say: "&wl", as: "iris", caption: "Liste" },
      { say: `&wl ${m("zephyr")}`, as: "iris", caption: "Ajout" },
      { say: `&wl ${m("zephyr")}`, as: "iris", caption: "Même commande une 2e fois : retrait" },
    ],
  },
  {
    id: "owner",
    command: "owner",
    title: "Owners",
    description: "Liste, ajout, refus d'un bot.",
    steps: [
      { say: "&owner", as: "nova", caption: "Liste" },
      { say: `&owner ${m("lyra")}`, as: "nova", caption: "Ajout" },
      { say: `&owner ${m("sentinel")}`, as: "nova", caption: "Cible = un bot" },
    ],
  },
  {
    id: "sys",
    command: "sys",
    title: "Systems",
    description: "Liste, ajout, retrait.",
    steps: [
      { say: "&sys", as: "nova", caption: "Liste" },
      { say: `&sys ${m("theo")}`, as: "nova", caption: "Ajout" },
      { say: `&sys ${m("atlas")}`, as: "nova", caption: "Retrait" },
    ],
  },

  // ---------------- &clearowner / &clearsys / &clearwl ----------------
  {
    id: "clearowner",
    command: "clearowner",
    title: "Vider les Owners",
    description: "Confirmation puis résultat.",
    steps: [
      { say: "&clearowner", as: "nova", caption: "Demande de confirmation" },
      { click: "clearowner_confirm", as: "nova", caption: "Après « Confirmer »" },
    ],
  },
  {
    id: "clearsys",
    command: "clearsys",
    title: "Vider les Systems",
    description: "Confirmation, puis quelqu'un d'autre clique (message visible par lui seul).",
    steps: [
      { say: "&clearsys", as: "nova", caption: "Demande de confirmation" },
      { click: "clearsys_confirm", as: "atlas", caption: "Quelqu'un d'autre clique sur « Confirmer »" },
    ],
  },
  {
    id: "clearwl-actuel",
    command: "clearwl",
    title: "&clearwl aujourd'hui",
    description:
      "Bug du bot actuel (inchangé ici) : clearwl.js est une copie de help.js, donc &clearwl ne répond pas.",
    steps: [{ say: "&clearwl", as: "nova" }],
  },
  {
    id: "clearwl-corrige",
    command: "clearwl",
    build: "variante",
    title: "Variante : &clearwl corrigé",
    description: "Correction optionnelle : &clearwl fonctionnerait comme &clearowner et &clearsys.",
    steps: [
      { say: "&clearwl", as: "nova", caption: "Demande de confirmation" },
      { click: "clearwl_confirm", as: "nova", caption: "Après « Confirmer »" },
    ],
  },

  // ---------------- Configuration (System+) ----------------
  {
    id: "change",
    command: "change",
    title: "Niveaux d'accès",
    description: "Utilisation, changement réussi, commande verrouillée, erreurs.",
    steps: [
      { say: "&change", as: "nova", caption: "Sans arguments" },
      { say: "&change bl wl", as: "nova", caption: "&bl ouvert à la Whitelist" },
      { say: "&change setperm wl", as: "nova", caption: "Commande verrouillée" },
      { say: "&change ban wl", as: "nova", caption: "Commande inconnue" },
      { say: "&change bl admin", as: "nova", caption: "Niveau invalide" },
    ],
  },
  {
    id: "permreset",
    command: "permreset",
    title: "Reset des permissions",
    description: "Avec des niveaux modifiés, puis une 2e fois (plus rien à réinitialiser).",
    data: (d) => {
      d["permissions.json"] = { bl: 1, stopbl: 3 };
    },
    steps: [
      { say: "&permreset", as: "nova", caption: "Niveaux modifiés réinitialisés" },
      { say: "&permreset", as: "nova", caption: "Rien à réinitialiser" },
    ],
  },
  {
    id: "setperm",
    command: "setperm",
    title: "Permissions individuelles",
    description: "Utilisation, liste, accorder, retirer.",
    steps: [
      { say: "&setperm", as: "nova", caption: "Sans arguments" },
      { say: `&setperm bl ${m("milo")}`, as: "nova", caption: "Accès individuel à &bl pour Milo" },
      { say: "&setperm bl", as: "nova", caption: "Liste pour &bl" },
      { say: `&setperm bl ${m("milo")}`, as: "nova", caption: "Même commande une 2e fois : retrait" },
      { say: "&setperm change", as: "nova", caption: "Commande verrouillée" },
    ],
  },
  {
    id: "helpimage",
    command: "helpimage",
    title: "Image du help",
    description: "Définir, afficher, lien invalide, retirer.",
    steps: [
      { say: "&helpimage", as: "nova", caption: "Aucune image" },
      { say: `&helpimage ${HELP_IMAGE}`, as: "nova", caption: "Nouvelle image (avec aperçu)" },
      { say: "&helpimage banniere", as: "nova", caption: "Lien invalide" },
      { say: "&helpimage clear", as: "nova", caption: "Retrait" },
    ],
  },

  // ---------------- Erreur générique ----------------
  {
    id: "erreur",
    command: "erreur",
    title: "Erreur inattendue",
    description: "Si une commande plante (ex : Discord refuse l'envoi), le bot répond à la personne.",
    steps: [
      {
        say: "&blstats",
        as: "atlas",
        failSend: "Missing Permissions",
        caption: "Réponse du bot quand une commande plante",
      },
    ],
  },
];

// Commandes, dans l'ordre de l'aperçu (+ texte d'intro de chaque section).
const COMMANDS = [
  ["help", "Liste des commandes selon le niveau d'accès."],
  ["bl", "Ajoute à la blacklist (+ ban), liste, recherche."],
  ["blsys", "Ajoute à la blacklist Système."],
  ["unbl", "Retire de la blacklist (+ déban)."],
  ["blinfo", "Fiche blacklist d'une personne."],
  ["info", "Historique complet d'une personne."],
  ["mybl", "Les blacklists qu'on a ajoutées soi-même."],
  ["blstats", "Statistiques de la blacklist."],
  ["stopbl", "Bloque temporairement les ajouts et retraits."],
  ["clearblacklist", "Vide la blacklist classique (alias &clearbl)."],
  ["clearinfo", "Vide l'historique d'une personne ou de tout le monde."],
  ["wl", "Gère la Whitelist."],
  ["owner", "Gère les Owners."],
  ["sys", "Gère les Systems."],
  ["clearowner", "Vide la liste des Owners."],
  ["clearsys", "Vide la liste des Systems."],
  ["clearwl", "Vide la Whitelist."],
  ["change", "Change le niveau requis d'une commande."],
  ["permreset", "Remet les niveaux par défaut."],
  ["setperm", "Accès individuel à une commande."],
  ["helpimage", "Image en haut du help."],
  ["erreur", "Message d'erreur générique (toutes commandes)."],
];

module.exports = { fixture, SCENARIOS, COMMANDS, NOW, USERS, ROLES, CHANNELS, BOT, HELP_IMAGE };
