// src/utils/commandTable.js
// Liste de toutes les commandes du bot affichées dans &help : nom,
// catégorie, description et prédicat d'accès.
//
// Pour ajouter une commande à &help : compléter buildCommandTable()
// ci-dessous avec son nom, sa catégorie, sa description et le même prédicat
// d'accès que celui utilisé au début de son fichier (généralement
// hasCommandAccess).

const { isSystem, getSystems } = require("./systemsManager");
const { isOwner } = require("./ownersManager");
const { isWhitelisted } = require("./whitelistManager");
const { hasCommandAccess } = require("./permissionsManager");

function hasAnyAccess(userId) {
  return (
    isSystem(userId) ||
    getSystems().includes(userId) ||
    isOwner(userId) ||
    isWhitelisted(userId)
  );
}

// Catégories du help, dans l'ordre d'affichage.
const CATEGORIES = [
  { id: "blacklist", label: "Blacklist" },
  { id: "consultation", label: "Consultation" },
  { id: "acces", label: "Listes d'accès" },
  { id: "reset", label: "Remise à zéro" },
  { id: "config", label: "Configuration" },
];

// Table de toutes les commandes du bot : nom, description, catégorie et
// prédicat d'accès. Utilise hasCommandAccess() pour refléter les
// modifications faites via &change ; &change et &permreset restent
// réservées au System+.
function buildCommandTable() {
  return [
    {
      name: "help",
      category: "consultation",
      description: "Affiche cette liste de commandes selon ton niveau d'accès.",
      hasAccess: (id) => hasCommandAccess("help", id),
    },
    {
      name: "bl",
      category: "blacklist",
      description: "Ajoute un utilisateur à la Blacklist (bannissement) ou affiche la liste.",
      hasAccess: (id) => hasCommandAccess("bl", id),
    },
    {
      name: "blsys",
      category: "blacklist",
      description: "Ajoute un utilisateur à la Blacklist de type Système.",
      hasAccess: (id) => hasCommandAccess("blsys", id),
    },
    {
      name: "unbl",
      category: "blacklist",
      description: "Retire un utilisateur de la Blacklist et le débannit.",
      hasAccess: (id) => hasCommandAccess("unbl", id),
    },
    {
      name: "blinfo",
      category: "consultation",
      description: "Affiche les informations de la Blacklist active d'un utilisateur.",
      hasAccess: (id) => hasCommandAccess("blinfo", id),
    },
    {
      name: "info",
      category: "consultation",
      description: "Affiche l'historique complet des blacklists (actives et passées) d'un utilisateur.",
      hasAccess: (id) => hasCommandAccess("info", id),
    },
    {
      name: "mybl",
      category: "consultation",
      description: "Affiche la liste des Blacklist que tu as toi-même ajoutées.",
      hasAccess: (id) => hasCommandAccess("mybl", id),
    },
    {
      name: "blstats",
      category: "consultation",
      description: "Affiche des statistiques globales sur la Blacklist (Systems et System+).",
      hasAccess: (id) => hasCommandAccess("blstats", id),
    },
    {
      name: "clearblacklist",
      category: "reset",
      description: "Débannit et retire toute la Blacklist classique (garde la Blacklist Système).",
      hasAccess: (id) => hasCommandAccess("clearblacklist", id),
    },
    {
      name: "clearinfo",
      category: "reset",
      description: "Supprime l'historique &info d'un utilisateur précis, ou de tout le monde.",
      hasAccess: (id) => hasCommandAccess("clearinfo", id),
    },
    {
      name: "wl",
      category: "acces",
      description: "Ajoute un utilisateur à la Whitelist, ou affiche la liste.",
      hasAccess: (id) => hasCommandAccess("wl", id),
    },
    {
      name: "clearwl",
      category: "reset",
      description: "Vide entièrement la liste des Whitelist.",
      hasAccess: (id) => hasCommandAccess("clearwl", id),
    },
    {
      name: "owner",
      category: "acces",
      description: "Ajoute/retire un utilisateur de la liste des Owners, ou affiche la liste.",
      hasAccess: (id) => hasCommandAccess("owner", id),
    },
    {
      name: "clearowner",
      category: "reset",
      description: "Vide entièrement la liste des Owners.",
      hasAccess: (id) => hasCommandAccess("clearowner", id),
    },
    {
      name: "sys",
      category: "acces",
      description: "Ajoute/retire un utilisateur de la liste des Systems, ou affiche la liste.",
      hasAccess: (id) => hasCommandAccess("sys", id),
    },
    {
      name: "clearsys",
      category: "reset",
      description: "Vide entièrement la liste des Systems.",
      hasAccess: (id) => hasCommandAccess("clearsys", id),
    },
    {
      name: "change",
      category: "config",
      description: "Modifie le niveau d'accès minimum requis pour une commande.",
      hasAccess: (id) => isSystem(id),
    },
    {
      name: "permreset",
      category: "config",
      description: "Réinitialise toutes les permissions modifiées à leur niveau par défaut.",
      hasAccess: (id) => isSystem(id),
    },
    {
      name: "setperm",
      category: "config",
      description: "Accorde/retire l'accès à une commande à un utilisateur précis, peu importe son niveau.",
      hasAccess: (id) => isSystem(id),
    },
    {
      name: "helpimage",
      category: "config",
      description: "Configure l'image affichée en haut de &help (System+ uniquement).",
      hasAccess: (id) => isSystem(id),
    },
    {
      name: "stopbl",
      category: "blacklist",
      description: "Bloque temporairement les ajouts et retraits de la Blacklist (sauf Sys et Sys+).",
      hasAccess: (id) => hasCommandAccess("stopbl", id),
    },
  ];
}

module.exports = { CATEGORIES, buildCommandTable, hasAnyAccess };
