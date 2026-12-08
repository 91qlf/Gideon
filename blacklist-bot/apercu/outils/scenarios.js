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

const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Autres membres : cibles d'ajout supplémentaires.
[["luka", 51], ["maya", 52]].forEach(([name, n]) => {
  PEOPLE.push({ key: name, n, username: name, globalName: cap(name), note: "membre" });
});

// Membres qui servent à remplir les listes longues (plus de 10 = 2 pages).
const FILLERS = ["ambre", "basile", "celia", "dante", "elsa", "felix", "gabin", "hana", "ines", "jules"];
FILLERS.forEach((name, i) => {
  PEOPLE.push({ key: name, n: 60 + i, username: name, globalName: cap(name), note: "membre (listes longues)" });
});

// Comptes d'un raid : recherche et &mybl sur plusieurs pages.
const RAIDERS = Array.from({ length: 9 }, (_, i) => `raid${String(i + 1).padStart(2, "0")}`);
RAIDERS.forEach((name, i) => {
  PEOPLE.push({ key: name, n: 140 + i, username: name, globalName: cap(name), note: "compte de raid" });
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
// Scénarios : pour chaque commande, TOUS ses cas possibles (réussite,
// refus, listes vides ou sur plusieurs pages, confirmations, absence de
// réponse…). Un scénario = un groupe de cas sur la photo de la commande.
// ------------------------------------------------------------------

const m = (key) => `<@${U[key].id}>`;
const ids = (keys) => keys.map((k) => U[k].id);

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

// --- Variantes des données de départ ---

const stopblActive = (d) => {
  d["stopbl.json"] = { until: NOW + 2 * H, setBy: U.nova.id, setAt: NOW - 10 * MIN };
};

// 9 comptes de raid ajoutés par Iris hier soir : la recherche « raid »
// et le &mybl d'Iris passent sur 2 pages.
const raidWave = (d) => {
  RAIDERS.forEach((name, i) => {
    const e = entry(name, "Compte de raid (vague du 7 décembre)", "iris", 15 * H - i * 2 * MIN);
    d["blacklist.json"].push(e);
    d["blacklistHistory.json"].push({ ...e, removedAt: null, removedBy: null, removedByUsername: null });
  });
};

// Le ban échoue sur « Serveur staff » (ex : rôle du bot trop bas).
const banFailsOnStaff = (guilds) =>
  guilds.map((g) => (g.name === "Serveur staff" ? { ...g, banFails: "Missing Permissions" } : g));

// Étapes communes aux commandes avec confirmation : Annuler, délai expiré,
// clic d'une autre personne (les étapes « hidden » ne sont pas montrées).
// Après le clic d'une autre personne, la confirmation ne répond plus : c'est
// déjà le comportement du bot actuel (collector limité à 1 clic).
function confirmOtherSteps(say, prefix, author, other) {
  return [
    { say, as: author, hidden: true },
    { click: `${prefix}_cancel`, as: author, caption: "Après « Annuler »" },
    { say, as: author, hidden: true },
    { end: "time", caption: "Sans réponse pendant 30 secondes" },
    { say, as: author, hidden: true },
    { click: `${prefix}_confirm`, as: other, caption: "Quelqu'un d'autre clique" },
    {
      click: `${prefix}_confirm`,
      as: author,
      caption: "Ensuite, les boutons ne répondent plus",
    },
  ];
}

// Liste paginée : page 1, clic d'une autre personne, page 2, fin du délai.
function pagerSteps(say, prefix, author, other, firstCaption = "Page 1") {
  return [
    { say, as: author, caption: firstCaption },
    { click: `${prefix}_next_0`, as: other, caption: "Quelqu'un d'autre clique sur les boutons" },
    { click: `${prefix}_next_0`, as: author, caption: "Clic sur › : page 2" },
    { end: "time", caption: "Après 2 minutes : boutons désactivés" },
  ];
}

const SCENARIOS = [
  // ======================= &help =======================
  {
    id: "help-niveaux",
    command: "help",
    title: "Selon le niveau d'accès",
    description: "Chacun ne voit que les commandes auxquelles il a accès, rangées par catégorie.",
    steps: [
      { say: "&help", as: "nova", caption: "System+ : toutes les commandes" },
      { say: "&help", as: "atlas", caption: "System" },
      { say: "&help", as: "iris", caption: "Owner" },
      { say: "&help", as: "milo", caption: "Whitelist" },
      { say: "&help", as: "zephyr", caption: "Sans accès : pas de réponse" },
    ],
  },
  {
    id: "help-image",
    command: "help",
    title: "Avec une image",
    description: "Avec une image configurée via &helpimage, elle reste tout en haut.",
    data: (d) => {
      d["config.json"] = { helpImage: HELP_IMAGE };
    },
    steps: [{ say: "&help", as: "milo", caption: "Image configurée avec &helpimage" }],
  },

  // ============ &help, option avec menu (à valider à part) ============
  {
    id: "help-menu",
    command: "help-menu",
    build: "variante",
    title: "Option : help avec menu",
    description:
      "Un accueil avec les catégories, puis un menu déroulant pour ouvrir chaque catégorie (comme le help de Looks).",
    steps: [
      { say: "&help", as: "nova", caption: "Accueil (menu ouvert pour montrer les choix)", openMenu: true },
      { select: { id: "help_menu", values: ["blacklist"] }, as: "nova", caption: "Catégorie « Blacklist »" },
      { select: { id: "help_menu", values: ["consultation"] }, as: "nova", caption: "Catégorie « Consultation »" },
      { select: { id: "help_menu", values: ["acces"] }, as: "nova", caption: "Catégorie « Listes d'accès »" },
      { select: { id: "help_menu", values: ["reset"] }, as: "nova", caption: "Catégorie « Remise à zéro »" },
      { select: { id: "help_menu", values: ["config"] }, as: "nova", caption: "Catégorie « Configuration »" },
      { select: { id: "help_menu", values: ["accueil"] }, as: "milo", caption: "Quelqu'un d'autre utilise le menu" },
      { end: "time", caption: "Après 2 minutes : menu désactivé" },
    ],
  },
  {
    id: "help-menu-whitelist",
    command: "help-menu",
    build: "variante",
    title: "Option : vue d'un membre Whitelist",
    description: "Le menu ne propose que les catégories accessibles.",
    steps: [{ say: "&help", as: "milo", caption: "Membre Whitelist (menu ouvert)", openMenu: true }],
  },

  // ======================= &bl =======================
  {
    id: "bl-liste",
    command: "bl",
    title: "Liste (&bl sans cible)",
    description: "Liste paginée, 10 par page, boutons ‹ › gris.",
    steps: [
      { say: "&bl", as: "iris", caption: "Page 1" },
      { click: "blacklist_next_0", as: "milo", caption: "Quelqu'un d'autre clique sur les boutons" },
      { click: "blacklist_next_0", as: "iris", caption: "Clic sur › : page 2" },
      { click: "blacklist_next_1", as: "iris", caption: "Page 3 (la dernière)" },
      { end: "time", caption: "Après 2 minutes : boutons désactivés" },
    ],
  },
  {
    id: "bl-liste-vide",
    command: "bl",
    title: "Liste vide, ID introuvable",
    description: "Quand personne n'est blacklist, et quand l'ID donné ne correspond à personne.",
    data: (d) => {
      d["blacklist.json"] = [];
    },
    steps: [
      { say: "&bl", as: "iris", caption: "Personne dans la blacklist" },
      { say: "&bl 199999999999999999 spam", as: "iris", caption: "ID introuvable : la liste s'affiche (ici vide)" },
    ],
  },
  {
    id: "bl-ajout",
    command: "bl",
    title: "Ajout",
    description: "Ajout réussi : réponse dans le salon, et log dans le salon de logs.",
    steps: [
      {
        say: `&bl ${m("zephyr")} Raid sur le serveur avec trois comptes`,
        as: "iris",
        caption: "Ajout réussi + log (rôles mentionnés au-dessus)",
      },
      { say: `&bl ${m("luka")}`, as: "iris", caption: "Sans raison : « Aucune raison spécifiée. »" },
    ],
  },
  {
    id: "bl-log-echec",
    command: "bl",
    title: "Ban impossible sur un serveur",
    description: "Le bot n'arrive pas à bannir sur un des serveurs (ex : son rôle est trop bas).",
    guilds: banFailsOnStaff,
    steps: [{ say: `&bl ${m("maya")} Spam de liens en MP`, as: "iris", caption: "Le log indique l'échec" }],
  },
  {
    id: "bl-log-config",
    command: "bl",
    title: "Log selon la configuration (.env)",
    description: "Sans rôles à mentionner, puis sans salon de logs.",
    env: { BLACKLIST_LOG_ROLE_1: "", BLACKLIST_LOG_ROLE_2: "" },
    steps: [
      { say: `&bl ${m("zephyr")} Spam de liens en MP`, as: "iris", caption: "Aucun rôle configuré : log sans mention" },
      {
        before: () => {
          delete process.env.BLACKLIST_LOG_CHANNEL_ID;
        },
        say: `&bl ${m("luka")} Spam de liens en MP`,
        as: "iris",
        caption: "Aucun salon de logs configuré : pas de log",
      },
    ],
  },
  {
    id: "bl-recherche",
    command: "bl",
    title: "Recherche (&bl search)",
    description: "&bl search <mot-clé> : filtre par raison, affichage détaillé.",
    steps: [
      { say: "&bl search raid", as: "iris", caption: "Résultats (une page)" },
      { say: "&bl search arnaque crypto", as: "iris", caption: "Aucun résultat" },
      { say: "&bl search", as: "iris", caption: "Sans mot-clé : rappel d'utilisation" },
    ],
  },
  {
    id: "bl-recherche-pages",
    command: "bl",
    title: "Recherche sur plusieurs pages",
    description: "Plus de 10 résultats : boutons ‹ ›, comme la liste.",
    data: raidWave,
    steps: [
      { say: "&bl search raid", as: "iris", caption: "Page 1" },
      { click: "blsearch_next_0", as: "iris", caption: "Clic sur › : page 2" },
      { end: "time", caption: "Après 2 minutes : boutons désactivés" },
    ],
  },
  {
    id: "bl-refus",
    command: "bl",
    title: "Refus",
    description: "Les cas où l'ajout est refusé.",
    steps: [
      { say: `&bl ${m("iris")} test`, as: "iris", caption: "Se blacklist soi-même" },
      { say: `&bl ${m("milo")} test`, as: "iris", caption: "Un membre du staff (seul le System+ peut)" },
      { say: `&bl ${m("nova")} test`, as: "iris", caption: "Le System+" },
      { say: `&bl ${m("sentinel")} test`, as: "iris", caption: "Un bot" },
      { say: `&bl ${m("vex")} récidive`, as: "iris", caption: "Déjà blacklist" },
      { say: `&bl ${m("zephyr")} spam`, as: "milo", caption: "Sans accès (Whitelist) : pas de réponse" },
    ],
  },
  {
    id: "bl-blocages",
    command: "bl",
    title: "Bloqué (&stopbl, limite par heure)",
    description: "Ajout bloqué par &stopbl, et limite de 5 ajouts par heure atteinte.",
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

  // ======================= &blsys =======================
  {
    id: "blsys",
    command: "blsys",
    title: "Ajout",
    description: "Ajout en blacklist système (+ log), et rappel d'utilisation sans cible.",
    steps: [
      { say: `&blsys ${m("zephyr")} Doxxing d'un membre du staff`, as: "atlas", caption: "Ajout réussi + log" },
      { say: "&blsys", as: "atlas", caption: "Sans cible : rappel d'utilisation" },
    ],
  },
  {
    id: "blsys-refus",
    command: "blsys",
    title: "Refus",
    description: "Les cas où l'ajout est refusé.",
    steps: [
      { say: `&blsys ${m("atlas")} test`, as: "atlas", caption: "Se blacklist soi-même" },
      { say: `&blsys ${m("milo")} test`, as: "atlas", caption: "Un membre du staff (seul le System+ peut)" },
      { say: `&blsys ${m("nova")} test`, as: "atlas", caption: "Le System+" },
      { say: `&blsys ${m("sentinel")} test`, as: "atlas", caption: "Un bot" },
      { say: `&blsys ${m("vex")} récidive`, as: "atlas", caption: "Déjà blacklist" },
      { say: `&blsys ${m("zephyr")} spam`, as: "iris", caption: "Sans accès (Owner) : pas de réponse" },
    ],
  },
  {
    id: "blsys-blocages",
    command: "blsys",
    title: "Bloqué (&stopbl, limite par heure)",
    description:
      "Pendant un &stopbl, seuls les Systems et le System+ peuvent ajouter. Pour le montrer, &blsys est ici ouvert aux Owners (&change blsys owner).",
    data: (d) => {
      stopblActive(d);
      d["permissions.json"] = { blsys: 2 };
    },
    steps: [
      { say: `&blsys ${m("zephyr")} spam`, as: "iris", caption: "Pendant un &stopbl (Owner)" },
      {
        before: (ctx) => {
          ctx.botRequire("src/utils/stopblManager.js").clearStopBl();
          fillRateLimit(ctx, "atlas", 40 * MIN);
        },
        say: `&blsys ${m("zephyr")} spam`,
        as: "atlas",
        caption: "Limite de 5 ajouts par heure atteinte (&bl et &blsys cumulés)",
      },
    ],
  },

  // ======================= &unbl =======================
  {
    id: "unbl",
    command: "unbl",
    title: "Retrait",
    description: "Retrait réussi, personne absente de la blacklist, cible manquante.",
    steps: [
      { say: `&unbl ${m("kaio")}`, as: "iris", caption: "Retrait réussi (+ déban)" },
      { say: `&unbl ${m("zephyr")}`, as: "iris", caption: "Pas dans la blacklist" },
      { say: "&unbl", as: "iris", caption: "Sans cible : pas de réponse" },
      { say: `&unbl ${m("vex")}`, as: "milo", caption: "Sans accès (Whitelist) : pas de réponse" },
    ],
  },
  {
    id: "unbl-systeme",
    command: "unbl",
    title: "Blacklist système",
    description: "Seul son auteur (ou le System+) peut la retirer.",
    steps: [
      { say: `&unbl ${m("nyx")}`, as: "iris", caption: "Ajoutée par quelqu'un d'autre : refusé" },
      { say: `&unbl ${m("nyx")}`, as: "atlas", caption: "Par son auteur : retrait réussi" },
      { say: `&unbl ${m("tox")}`, as: "nova", caption: "Par le System+ : retrait réussi" },
    ],
  },
  {
    id: "unbl-stopbl",
    command: "unbl",
    title: "Pendant un &stopbl",
    description: "Les retraits sont bloqués aussi, sauf pour les Systems et le System+.",
    data: stopblActive,
    steps: [
      { say: `&unbl ${m("kaio")}`, as: "iris", caption: "Owner : bloqué" },
      { say: `&unbl ${m("kaio")}`, as: "atlas", caption: "System : retrait réussi" },
    ],
  },

  // ======================= &blinfo =======================
  {
    id: "blinfo",
    command: "blinfo",
    title: "Fiche",
    description: "Fiche d'une personne blacklist, avec son avatar.",
    // Nox : ancienne entrée au format d'origine du fichier (juste l'ID).
    data: (d) => {
      d["blacklist.json"].push(U.nox.id);
    },
    steps: [
      { say: `&blinfo ${m("vex")}`, as: "milo", caption: "Blacklist classique" },
      { say: `&blinfo ${m("tox")}`, as: "milo", caption: "Blacklist système" },
      { say: `&blinfo ${m("nox")}`, as: "milo", caption: "Ancienne entrée (sans auteur, date ni raison)" },
    ],
  },
  {
    id: "blinfo-erreurs",
    command: "blinfo",
    title: "Erreurs",
    description: "Cible absente de la blacklist, manquante, ou bot.",
    steps: [
      { say: `&blinfo ${m("zephyr")}`, as: "milo", caption: "Pas dans la blacklist" },
      { say: "&blinfo", as: "milo", caption: "Sans cible" },
      { say: `&blinfo ${m("sentinel")}`, as: "milo", caption: "Un bot" },
      { say: `&blinfo ${m("vex")}`, as: "zephyr", caption: "Sans accès : pas de réponse" },
    ],
  },

  // ======================= &info =======================
  {
    id: "info",
    command: "info",
    title: "Historique sur plusieurs pages",
    description: "5 entrées par page, boutons ‹ ›.",
    steps: pagerSteps(`&info ${m("vex")}`, "info", "milo", "lyra", "Page 1 (6 blacklists, dont 5 retirées)"),
  },
  {
    id: "info-cas",
    command: "info",
    title: "Autres cas",
    description: "Une seule entrée, blacklist retirée, aucun historique, cible manquante.",
    steps: [
      { say: `&info ${m("tox")}`, as: "milo", caption: "Une entrée : blacklist système en cours" },
      { say: `&info ${m("nox")}`, as: "milo", caption: "Ancienne blacklist, retirée depuis" },
      { say: `&info ${m("zephyr")}`, as: "milo", caption: "Aucun historique" },
      { say: "&info", as: "milo", caption: "Sans cible : pas de réponse" },
      { say: `&info ${m("vex")}`, as: "zephyr", caption: "Sans accès : pas de réponse" },
    ],
  },

  // ======================= &mybl =======================
  {
    id: "mybl",
    command: "mybl",
    title: "Mes blacklists",
    description: "Les blacklists actives ajoutées par la personne qui tape la commande.",
    steps: [
      { say: "&mybl", as: "iris", caption: "Une page (8 ajouts)" },
      { say: "&mybl", as: "milo", caption: "Sans accès (Whitelist) : pas de réponse" },
    ],
  },
  {
    id: "mybl-pages",
    command: "mybl",
    title: "Plus de 10 ajouts",
    description: "10 par page, boutons ‹ ›.",
    data: raidWave,
    steps: pagerSteps("&mybl", "mybl", "iris", "theo", "Page 1 (17 ajouts)"),
  },
  {
    id: "mybl-vide",
    command: "mybl",
    title: "Aucun ajout",
    description: "Personne n'a été ajouté par cette personne.",
    data: (d) => {
      d["blacklist.json"] = d["blacklist.json"].filter((e) => e.addedBy !== U.theo.id);
    },
    steps: [{ say: "&mybl", as: "theo", caption: "Aucune blacklist active ajoutée" }],
  },

  // ======================= &blstats =======================
  {
    id: "blstats",
    command: "blstats",
    title: "Statistiques",
    description: "Statistiques globales de la blacklist.",
    steps: [
      { say: "&blstats", as: "atlas", caption: "Statistiques" },
      { say: "&blstats", as: "iris", caption: "Sans accès (Owner) : pas de réponse" },
    ],
  },
  {
    id: "blstats-vide",
    command: "blstats",
    title: "Aucune donnée",
    description: "Blacklist et historique vides.",
    data: (d) => {
      d["blacklist.json"] = [];
      d["blacklistHistory.json"] = [];
    },
    steps: [{ say: "&blstats", as: "atlas", caption: "Blacklist et historique vides" }],
  },

  // ======================= &stopbl =======================
  {
    id: "stopbl",
    command: "stopbl",
    title: "Blocage temporaire",
    description: "État, activation, désactivation, durée invalide.",
    steps: [
      { say: "&stopbl", as: "nova", caption: "État : aucun blocage" },
      { say: "&stopbl 2h", as: "nova", caption: "Activation pour 2 heures" },
      { say: "&stopbl", as: "nova", caption: "État pendant le blocage" },
      { say: "&stopbl off", as: "nova", caption: "Désactivation" },
      { say: "&stopbl off", as: "nova", caption: "Désactivation alors qu'aucun blocage n'est actif" },
      { say: "&stopbl demain", as: "nova", caption: "Durée invalide" },
      { say: "&stopbl 1h", as: "atlas", caption: "Sans accès (System) : pas de réponse" },
    ],
  },

  // ======================= &clearblacklist =======================
  {
    id: "clearblacklist",
    command: "clearblacklist",
    title: "Confirmation",
    description: "Confirmation (bouton rouge : action irréversible) puis résultat.",
    steps: [
      { say: "&clearbl", as: "nova", caption: "Demande de confirmation (&clearbl ou &clearblacklist)" },
      { click: "clearblacklist_confirm", as: "nova", caption: "Après « Confirmer »" },
    ],
  },
  {
    id: "clearblacklist-autres",
    command: "clearblacklist",
    title: "Annulation, délai, autre personne",
    description: "Les autres issues possibles de la confirmation.",
    steps: confirmOtherSteps("&clearbl", "clearblacklist", "nova", "atlas"),
  },
  {
    id: "clearblacklist-vide",
    command: "clearblacklist",
    title: "Rien à vider, sans accès",
    description: "Il ne reste que des blacklists système (non concernées).",
    data: (d) => {
      d["blacklist.json"] = d["blacklist.json"].filter((e) => e.type === "system");
    },
    steps: [
      { say: "&clearbl", as: "nova", caption: "Rien à vider" },
      { say: "&clearbl", as: "atlas", caption: "Sans accès (System) : pas de réponse" },
    ],
  },

  // ======================= &clearinfo =======================
  {
    id: "clearinfo",
    command: "clearinfo",
    title: "Une personne",
    description: "Vide l'historique d'une personne, après confirmation.",
    steps: [
      { say: `&clearinfo ${m("vex")}`, as: "nova", caption: "Demande de confirmation" },
      { click: "clearinfo_confirm", as: "nova", caption: "Après « Confirmer »" },
      { say: `&clearinfo ${m("vex")}`, as: "nova", caption: "Aucun historique (déjà vidé)" },
      { say: `&clearinfo ${m("kaio")}`, as: "nova", hidden: true },
      { click: "clearinfo_cancel", as: "nova", caption: "Après « Annuler »" },
      { say: `&clearinfo ${m("kaio")}`, as: "nova", hidden: true },
      { end: "time", caption: "Sans réponse pendant 30 secondes" },
    ],
  },
  {
    id: "clearinfo-all",
    command: "clearinfo",
    title: "Tout le monde (&clearinfo all)",
    description: "Vide l'historique de tout le monde, après confirmation.",
    steps: [
      { say: "&clearinfo all", as: "nova", caption: "Demande de confirmation" },
      { click: "clearinfo_all_confirm", as: "nova", caption: "Après « Confirmer »" },
      { say: "&clearinfo all", as: "nova", hidden: true },
      { click: "clearinfo_all_cancel", as: "nova", caption: "Après « Annuler »" },
      { say: "&clearinfo all", as: "nova", hidden: true },
      { end: "time", caption: "Sans réponse pendant 30 secondes" },
    ],
  },
  {
    id: "clearinfo-divers",
    command: "clearinfo",
    title: "Autres cas",
    description: "Cible manquante, clic d'une autre personne, sans accès.",
    steps: [
      { say: "&clearinfo", as: "nova", caption: "Sans cible : rappel d'utilisation" },
      { say: `&clearinfo ${m("kaio")}`, as: "nova", hidden: true },
      { click: "clearinfo_confirm", as: "atlas", caption: "Quelqu'un d'autre clique" },
      { click: "clearinfo_confirm", as: "nova", caption: "Ensuite, les boutons ne répondent plus" },
      { say: `&clearinfo ${m("vex")}`, as: "atlas", caption: "Sans accès (System) : pas de réponse" },
    ],
  },

  // ======================= &wl =======================
  {
    id: "wl",
    command: "wl",
    title: "Liste, ajout, retrait",
    description: "La même commande ajoute ou retire selon que la personne est déjà dans la liste.",
    steps: [
      { say: "&wl", as: "iris", caption: "Liste (&wl ou &whitelist)" },
      { say: `&wl ${m("zephyr")}`, as: "iris", caption: "Ajout" },
      { say: `&wl ${m("zephyr")}`, as: "iris", caption: "Même commande une 2e fois : retrait" },
      { say: `&wl ${m("sentinel")}`, as: "iris", caption: "Un bot : refusé" },
      { say: "&wl", as: "milo", caption: "Sans accès (Whitelist) : pas de réponse" },
    ],
  },
  {
    id: "wl-pages",
    command: "wl",
    title: "Plus de 10 membres",
    description: "10 par page, boutons ‹ ›.",
    data: (d) => {
      d["whitelist.json"].push(...ids(FILLERS.slice(0, 8)));
    },
    steps: pagerSteps("&wl", "whitelist", "iris", "theo"),
  },
  {
    id: "wl-vide",
    command: "wl",
    title: "Liste vide",
    description: "Personne dans la whitelist.",
    data: (d) => {
      d["whitelist.json"] = [];
    },
    steps: [{ say: "&wl", as: "iris", caption: "Personne dans la whitelist" }],
  },

  // ======================= &owner =======================
  {
    id: "owner",
    command: "owner",
    title: "Liste, ajout, retrait",
    description: "La même commande ajoute ou retire selon que la personne est déjà dans la liste.",
    steps: [
      { say: "&owner", as: "nova", caption: "Liste" },
      { say: `&owner ${m("lyra")}`, as: "nova", caption: "Ajout" },
      { say: `&owner ${m("lyra")}`, as: "nova", caption: "Même commande une 2e fois : retrait" },
      { say: `&owner ${m("sentinel")}`, as: "nova", caption: "Un bot : refusé" },
      { say: "&owner", as: "iris", caption: "Sans accès (Owner) : pas de réponse" },
    ],
  },
  {
    id: "owner-pages",
    command: "owner",
    title: "Plus de 10 Owners",
    description: "10 par page, boutons ‹ ›.",
    data: (d) => {
      d["owners.json"].push(...ids(FILLERS.slice(0, 9)));
    },
    steps: pagerSteps("&owner", "owner", "nova", "atlas"),
  },
  {
    id: "owner-vide",
    command: "owner",
    title: "Liste vide",
    description: "Aucun Owner.",
    data: (d) => {
      d["owners.json"] = [];
    },
    steps: [{ say: "&owner", as: "nova", caption: "Aucun Owner" }],
  },

  // ======================= &sys =======================
  {
    id: "sys",
    command: "sys",
    title: "Liste, ajout, retrait",
    description: "La même commande ajoute ou retire selon que la personne est déjà dans la liste.",
    steps: [
      { say: "&sys", as: "nova", caption: "Liste" },
      { say: `&sys ${m("theo")}`, as: "nova", caption: "Ajout" },
      { say: `&sys ${m("theo")}`, as: "nova", caption: "Même commande une 2e fois : retrait" },
      { say: `&sys ${m("sentinel")}`, as: "nova", caption: "Un bot : refusé" },
      { say: "&sys", as: "atlas", caption: "Sans accès (System) : pas de réponse" },
    ],
  },
  {
    id: "sys-pages",
    command: "sys",
    title: "Plus de 10 Systems",
    description: "10 par page, boutons ‹ ›.",
    data: (d) => {
      d["systems.json"].push(...ids(FILLERS));
    },
    steps: pagerSteps("&sys", "sys", "nova", "atlas"),
  },
  {
    id: "sys-vide",
    command: "sys",
    title: "Liste vide",
    description: "Aucun System.",
    data: (d) => {
      d["systems.json"] = [];
    },
    steps: [{ say: "&sys", as: "nova", caption: "Aucun System" }],
  },

  // ======================= &clearowner / &clearsys =======================
  {
    id: "clearowner",
    command: "clearowner",
    title: "Confirmation",
    description: "Confirmation puis résultat.",
    steps: [
      { say: "&clearowner", as: "nova", caption: "Demande de confirmation" },
      { click: "clearowner_confirm", as: "nova", caption: "Après « Confirmer »" },
    ],
  },
  {
    id: "clearowner-autres",
    command: "clearowner",
    title: "Annulation, délai, autre personne",
    description: "Les autres issues possibles de la confirmation.",
    steps: [
      ...confirmOtherSteps("&clearowner", "clearowner", "nova", "atlas"),
      { say: "&clearowner", as: "atlas", caption: "Sans accès (System) : pas de réponse" },
    ],
  },
  {
    id: "clearsys",
    command: "clearsys",
    title: "Confirmation",
    description: "Confirmation puis résultat.",
    steps: [
      { say: "&clearsys", as: "nova", caption: "Demande de confirmation" },
      { click: "clearsys_confirm", as: "nova", caption: "Après « Confirmer »" },
    ],
  },
  {
    id: "clearsys-autres",
    command: "clearsys",
    title: "Annulation, délai, autre personne",
    description: "Les autres issues possibles de la confirmation.",
    steps: [
      ...confirmOtherSteps("&clearsys", "clearsys", "nova", "atlas"),
      { say: "&clearsys", as: "atlas", caption: "Sans accès (System) : pas de réponse" },
    ],
  },

  // ======================= &clearwl =======================
  {
    id: "clearwl-actuel",
    command: "clearwl",
    // Sert seulement à la vérification (comparé au bot actuel) : pas montré
    // dans l'aperçu, qui ne montre que le nouveau style.
    preview: false,
    title: "Aujourd'hui (inchangé)",
    description:
      "Bug du bot actuel, laissé tel quel : clearwl.js est une copie de help.js, donc &clearwl ne répond pas.",
    steps: [{ say: "&clearwl", as: "nova", caption: "Pas de réponse (bug actuel)" }],
  },
  {
    id: "clearwl-corrige",
    command: "clearwl",
    build: "variante",
    title: "Option : &clearwl corrigé",
    description: "Sans cette correction, &clearwl ne répond pas. Avec, il fonctionne comme &clearowner et &clearsys.",
    steps: [
      { say: "&clearwl", as: "nova", caption: "Demande de confirmation" },
      { click: "clearwl_confirm", as: "nova", caption: "Après « Confirmer »" },
      ...confirmOtherSteps("&clearwl", "clearwl", "nova", "atlas"),
      { say: "&clearwl", as: "atlas", caption: "Sans accès (System) : pas de réponse" },
    ],
  },

  // ======================= Configuration (System+) =======================
  {
    id: "change",
    command: "change",
    title: "Niveaux d'accès",
    description: "Utilisation, changement réussi, commande verrouillée, erreurs.",
    steps: [
      { say: "&change", as: "nova", caption: "Sans arguments : rappel d'utilisation" },
      { say: "&change bl wl", as: "nova", caption: "&bl ouvert à la Whitelist" },
      { say: "&change setperm wl", as: "nova", caption: "Commande verrouillée" },
      { say: "&change ban wl", as: "nova", caption: "Commande inconnue" },
      { say: "&change bl admin", as: "nova", caption: "Niveau invalide" },
      { say: "&change bl wl", as: "atlas", caption: "Pas System+ : pas de réponse" },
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
      { say: "&permreset", as: "atlas", caption: "Pas System+ : pas de réponse" },
    ],
  },
  {
    id: "setperm",
    command: "setperm",
    title: "Accorder, lister, retirer",
    description: "La même commande accorde ou retire l'accès individuel.",
    steps: [
      { say: "&setperm", as: "nova", caption: "Sans arguments : rappel d'utilisation" },
      { say: `&setperm bl ${m("milo")}`, as: "nova", caption: "Accès individuel à &bl pour Milo" },
      { say: "&setperm bl", as: "nova", caption: "Liste pour &bl" },
      { say: `&setperm bl ${m("milo")}`, as: "nova", caption: "Même commande une 2e fois : retrait" },
      { say: "&setperm blstats", as: "nova", caption: "Liste vide" },
    ],
  },
  {
    id: "setperm-erreurs",
    command: "setperm",
    title: "Erreurs",
    description: "Commande verrouillée ou inconnue, bot, personne introuvable.",
    steps: [
      { say: "&setperm change", as: "nova", caption: "Commande verrouillée" },
      { say: `&setperm ban ${m("milo")}`, as: "nova", caption: "Commande inconnue" },
      { say: `&setperm bl ${m("sentinel")}`, as: "nova", caption: "Un bot" },
      { say: "&setperm bl milo", as: "nova", caption: "Personne introuvable : rappel d'utilisation" },
      { say: `&setperm bl ${m("milo")}`, as: "atlas", caption: "Pas System+ : pas de réponse" },
    ],
  },
  {
    id: "helpimage",
    command: "helpimage",
    title: "Image du help",
    description: "Afficher, définir, lien invalide, retirer.",
    steps: [
      { say: "&helpimage", as: "nova", caption: "Aucune image" },
      { say: `&helpimage ${HELP_IMAGE}`, as: "nova", caption: "Nouvelle image (avec aperçu)" },
      { say: "&helpimage", as: "nova", caption: "Afficher l'image configurée" },
      { say: "&helpimage banniere", as: "nova", caption: "Lien invalide" },
      { say: "&helpimage clear", as: "nova", caption: "Retrait" },
      { say: "&helpimage clear", as: "atlas", caption: "Pas System+ : pas de réponse" },
    ],
  },

  // ======================= Erreur générique =======================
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

// Commandes, dans l'ordre de l'aperçu : une section de la page et une photo
// chacune. access = niveau requis par défaut ; locked = réservé au System+,
// non modifiable avec &change.
const COMMANDS = [
  { id: "help", icon: "help", label: "&help", desc: "Liste des commandes selon le niveau d'accès.", access: "Whitelist" },
  {
    id: "help-menu",
    icon: "help",
    label: "&help · option menu",
    desc: "Option : le help avec un menu déroulant, comme celui de Looks.",
    access: "Whitelist",
    variant: true,
  },
  { id: "bl", icon: "bl", label: "&bl", desc: "Ajoute à la blacklist (+ ban), affiche la liste, recherche.", access: "Owner" },
  { id: "blsys", icon: "blsys", label: "&blsys", desc: "Ajoute à la blacklist système : seul son auteur peut la retirer.", access: "System" },
  { id: "unbl", icon: "unbl", label: "&unbl", desc: "Retire de la blacklist (+ déban).", access: "Owner" },
  { id: "blinfo", icon: "blinfo", label: "&blinfo", desc: "Fiche blacklist d'une personne.", access: "Whitelist" },
  { id: "info", icon: "info", label: "&info", desc: "Historique complet d'une personne.", access: "Whitelist" },
  { id: "mybl", icon: "mybl", label: "&mybl", desc: "Les blacklists qu'on a ajoutées soi-même.", access: "Owner" },
  { id: "blstats", icon: "blstats", label: "&blstats", desc: "Statistiques de la blacklist.", access: "System" },
  { id: "stopbl", icon: "stopbl", label: "&stopbl", desc: "Bloque temporairement les ajouts et retraits.", access: "System+" },
  {
    id: "clearblacklist",
    icon: "clearblacklist",
    label: "&clearblacklist",
    desc: "Vide la blacklist classique (alias &clearbl).",
    access: "System+",
  },
  { id: "clearinfo", icon: "clearinfo", label: "&clearinfo", desc: "Vide l'historique d'une personne ou de tout le monde.", access: "System+" },
  { id: "wl", icon: "wl", label: "&wl", desc: "Gère la Whitelist (alias &whitelist).", access: "Owner" },
  { id: "owner", icon: "owner", label: "&owner", desc: "Gère les Owners.", access: "System+" },
  { id: "sys", icon: "sys", label: "&sys", desc: "Gère les Systems.", access: "System+" },
  { id: "clearowner", icon: "clearowner", label: "&clearowner", desc: "Vide la liste des Owners.", access: "System+" },
  { id: "clearsys", icon: "clearsys", label: "&clearsys", desc: "Vide la liste des Systems.", access: "System+" },
  { id: "clearwl", icon: "clearwl", label: "&clearwl", desc: "Vide la Whitelist (correction proposée en option).", access: "System+" },
  { id: "change", icon: "change", label: "&change", desc: "Change le niveau requis d'une commande.", access: "System+", locked: true },
  { id: "permreset", icon: "permreset", label: "&permreset", desc: "Remet les niveaux par défaut.", access: "System+", locked: true },
  { id: "setperm", icon: "setperm", label: "&setperm", desc: "Accès individuel à une commande.", access: "System+", locked: true },
  { id: "helpimage", icon: "helpimage", label: "&helpimage", desc: "Image en haut du help.", access: "System+", locked: true },
  {
    id: "erreur",
    icon: "ui_error",
    label: "Erreur générique",
    desc: "Réponse du bot quand une commande plante, quelle qu'elle soit.",
    access: null,
  },
];

module.exports = { fixture, SCENARIOS, COMMANDS, NOW, USERS, ROLES, CHANNELS, BOT, HELP_IMAGE };
