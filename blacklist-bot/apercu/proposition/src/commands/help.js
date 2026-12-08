// src/commands/help.js
// &help -> affiche les commandes accessibles à la personne, selon son
// niveau d'accès (Whitelist / Owner / System / System+), en tenant compte
// des éventuelles modifications faites via &change.
// N'affiche RIEN (retourne silencieusement) si la personne n'a accès à
// aucune commande du bot.
//
// Pour ajouter une commande à cette liste : compléter buildCommandTable()
// dans src/utils/commandTable.js.
//
// Configuration requise dans .env :
//   HELP_IMAGE_URL=https://lien-vers-ton-image.png
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot). Les
// commandes sont rangées par catégorie, chacune avec son icône.

const { ContainerBuilder } = require("discord.js");
const { getOwnerIds } = require("../utils/systemsManager");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getUserLevel, levelLabel } = require("../utils/permissionLevels");
const { getHelpImage } = require("../utils/configManager");
const { CATEGORIES, buildCommandTable } = require("../utils/commandTable");
const { emoji } = require("../utils/emojis");
const ui = require("../utils/ui");

// Une ligne par commande : icône, `&nom`, description.
function commandLine(prefix, cmd) {
  const icon = emoji(cmd.name);
  return `${icon ? `${icon} ` : ""}\`${prefix}${cmd.name}\` · ${cmd.description}`;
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
    // si rien n'a été configuré via la commande), toujours tout en haut.
    const imageUrl = getHelpImage();
    if (imageUrl) {
      ui.gallery(container, imageUrl);
    }

    ui.addText(
      container,
      ui.heading(
        "help",
        "Help",
        `${ui.plural(commands.length, "commande")} disponible${commands.length > 1 ? "s" : ""} pour toi · niveau d'accès \`${levelLabel(getUserLevel(authorId))}\` (préfixe \`${prefix}\`)`
      )
    );

    ui.separator(container);

    // Une catégorie = un bloc de texte (libellé en gras, puis ses commandes).
    for (const category of CATEGORIES) {
      const lines = commands
        .filter((cmd) => cmd.category === category.id)
        .map((cmd) => commandLine(prefix, cmd));
      if (lines.length) ui.addText(container, `**${category.label}**`, ...lines);
    }

    ui.separator(container);

    // Le premier ID de OWNER_ID est considéré comme le créateur du bot.
    const ownerId = getOwnerIds()[0];

    ui.addText(
      container,
      `-# Made by ${ownerId ? `<@${ownerId}>` : "Inconnu"} · <t:${Math.floor(Date.now() / 1000)}:f>`
    );

    return ui.send(message, container);
  },
};
