// src/commands/help.js
// &help -> affiche les commandes accessibles à la personne, selon son
// niveau d'accès (Whitelist / Owner / System / System+), en tenant compte
// des éventuelles modifications faites via &change.
// N'affiche RIEN (retourne silencieusement) si la personne n'a accès à
// aucune commande du bot.
//
// Pour ajouter une commande à cette liste : compléter buildCommandTable()
// ci-dessous avec son nom, sa description, et le même prédicat d'accès que
// celui utilisé au début de son fichier (généralement hasCommandAccess).
//
// Configuration requise dans .env :
//   HELP_IMAGE_URL=https://lien-vers-ton-image.png

const {
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
  MessageFlags,
} = require("discord.js");
const { isSystem, getSystems, getOwnerIds } = require("../utils/systemsManager");
const { isOwner } = require("../utils/ownersManager");
const { isWhitelisted } = require("../utils/whitelistManager");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getUserLevel, levelLabel } = require("../utils/permissionLevels");
const { getHelpImage } = require("../utils/configManager");

function hasAnyAccess(userId) {
  return (
    isSystem(userId) ||
    getSystems().includes(userId) ||
    isOwner(userId) ||
    isWhitelisted(userId)
  );
}

// Table de toutes les commandes du bot : nom, description, et prédicat
// d'accès. Utilise hasCommandAccess() pour refléter les modifications
// faites via &change ; &change et &permreset restent réservées au System+.
function buildCommandTable() {
  return [
    {
      name: "help",
      description: "Affiche cette liste de commandes selon ton niveau d'accès.",
      hasAccess: (id) => hasCommandAccess("help", id),
    },
    {
      name: "bl",
      description: "Ajoute un utilisateur à la Blacklist (bannissement) ou affiche la liste.",
      hasAccess: (id) => hasCommandAccess("bl", id),
    },
    {
      name: "blsys",
      description: "Ajoute un utilisateur à la Blacklist de type Système.",
      hasAccess: (id) => hasCommandAccess("blsys", id),
    },
    {
      name: "unbl",
      description: "Retire un utilisateur de la Blacklist et le débannit.",
      hasAccess: (id) => hasCommandAccess("unbl", id),
    },
    {
      name: "blinfo",
      description: "Affiche les informations de la Blacklist active d'un utilisateur.",
      hasAccess: (id) => hasCommandAccess("blinfo", id),
    },
    {
      name: "info",
      description: "Affiche l'historique complet des blacklists (actives et passées) d'un utilisateur.",
      hasAccess: (id) => hasCommandAccess("info", id),
    },
    {
      name: "mybl",
      description: "Affiche la liste des Blacklist que tu as toi-même ajoutées.",
      hasAccess: (id) => hasCommandAccess("mybl", id),
    },
    {
      name: "blstats",
      description: "Affiche des statistiques globales sur la Blacklist (Systems et System+).",
      hasAccess: (id) => hasCommandAccess("blstats", id),
    },
    {
      name: "clearblacklist",
      description: "Débannit et retire toute la Blacklist classique (garde la Blacklist Système).",
      hasAccess: (id) => hasCommandAccess("clearblacklist", id),
    },
    {
      name: "clearinfo",
      description: "Supprime l'historique &info d'un utilisateur précis, ou de tout le monde.",
      hasAccess: (id) => hasCommandAccess("clearinfo", id),
    },
    {
      name: "wl",
      description: "Ajoute un utilisateur à la Whitelist, ou affiche la liste.",
      hasAccess: (id) => hasCommandAccess("wl", id),
    },
    {
      name: "clearwl",
      description: "Vide entièrement la liste des Whitelist.",
      hasAccess: (id) => hasCommandAccess("clearwl", id),
    },
    {
      name: "owner",
      description: "Ajoute/retire un utilisateur de la liste des Owners, ou affiche la liste.",
      hasAccess: (id) => hasCommandAccess("owner", id),
    },
    {
      name: "clearowner",
      description: "Vide entièrement la liste des Owners.",
      hasAccess: (id) => hasCommandAccess("clearowner", id),
    },
    {
      name: "sys",
      description: "Ajoute/retire un utilisateur de la liste des Systems, ou affiche la liste.",
      hasAccess: (id) => hasCommandAccess("sys", id),
    },
    {
      name: "clearsys",
      description: "Vide entièrement la liste des Systems.",
      hasAccess: (id) => hasCommandAccess("clearsys", id),
    },
    {
      name: "change",
      description: "Modifie le niveau d'accès minimum requis pour une commande.",
      hasAccess: (id) => isSystem(id),
    },
    {
      name: "permreset",
      description: "Réinitialise toutes les permissions modifiées à leur niveau par défaut.",
      hasAccess: (id) => isSystem(id),
    },
    {
      name: "setperm",
      description: "Accorde/retire l'accès à une commande à un utilisateur précis, peu importe son niveau.",
      hasAccess: (id) => isSystem(id),
    },
    {
      name: "helpimage",
      description: "Configure l'image affichée en haut de &help (System+ uniquement).",
      hasAccess: (id) => isSystem(id),
    },
    {
      name: "stopbl",
      description: "Bloque temporairement les ajouts et retraits de la Blacklist (sauf Sys et Sys+).",
      hasAccess: (id) => hasCommandAccess("stopbl", id),
    },
  ];
}

module.exports = {
  name: "help",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   * @param {import("discord.js").Client} client
   */
  async execute(message, args, client) {
    const authorId = message.author.id;
    if (!hasCommandAccess("help", authorId)) return;

    const prefix = client.prefix || "&";
    const commands = buildCommandTable().filter((cmd) => cmd.hasAccess(authorId));

    const container = new ContainerBuilder();

    // Image configurable via &helpimage (retombe sur HELP_IMAGE_URL du .env
    // si rien n'a été configuré via la commande).
    const imageUrl = getHelpImage();
    if (imageUrl) {
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL(imageUrl)
        )
      );
      container.addSeparatorComponents(new SeparatorBuilder());
    }

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `# Votre niveau d'accès est : \`${levelLabel(getUserLevel(authorId))}\``
      )
    );

    const commandsList = commands
      .map((cmd) => `\`${prefix}${cmd.name}\` - ${cmd.description}`)
      .join("\n");

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(commandsList)
    );

    container.addSeparatorComponents(new SeparatorBuilder());

    const dateStr = new Date().toLocaleString("fr-FR");
    // Le premier ID de OWNER_ID est considéré comme le créateur du bot.
    const ownerId = getOwnerIds()[0];

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# Made by ${ownerId ? `<@${ownerId}>` : "Inconnu"} - ${dateStr}`
      )
    );

    return message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  },
};