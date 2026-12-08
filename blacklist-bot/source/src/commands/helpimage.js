// src/commands/helpimage.js
// &helpimage <lien>  -> définit l'image affichée en haut de &help
// &helpimage clear   -> retire l'image configurée (retombe sur HELP_IMAGE_URL du .env, si défini)
// &helpimage         -> affiche le lien actuellement configuré
// Réservée strictement au System+ (OWNER_ID), comme &change et &permreset.

const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require("discord.js");
const { isSystem } = require("../utils/systemsManager");
const { getHelpImage, setHelpImage, clearHelpImage } = require("../utils/configManager");

function reply(message, text) {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(text)
  );
  return message.channel.send({
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

const URL_REGEX = /^https?:\/\/\S+$/i;

module.exports = {
  name: "helpimage",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    if (!isSystem(message.author.id)) return;

    const [arg] = args;

    if (!arg) {
      const current = getHelpImage();
      return reply(
        message,
        current
          ? `L'image actuellement configurée pour \`&help\` est :\n${current}`
          : "Aucune image n'est actuellement configurée pour `&help`."
      );
    }

    if (arg.toLowerCase() === "clear") {
      clearHelpImage();
      return reply(message, "L'image de `&help` a été réinitialisée.");
    }

    if (!URL_REGEX.test(arg)) {
      return reply(
        message,
        "Utilisation : `&helpimage <lien>` ou `&helpimage clear`."
      );
    }

    setHelpImage(arg);

    return reply(message, `L'image de \`&help\` a été mise à jour :\n${arg}`);
  },
};