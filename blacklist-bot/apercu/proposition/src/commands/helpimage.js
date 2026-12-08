// src/commands/helpimage.js
// &helpimage <lien>  -> définit l'image affichée en haut de &help
// &helpimage clear   -> retire l'image configurée (retombe sur HELP_IMAGE_URL du .env, si défini)
// &helpimage         -> affiche le lien actuellement configuré
// Réservée strictement au System+ (OWNER_ID), comme &change et &permreset.
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot). L'image
// est aussi affichée en aperçu sous le lien.

const { isSystem } = require("../utils/systemsManager");
const { getHelpImage, setHelpImage, clearHelpImage } = require("../utils/configManager");
const ui = require("../utils/ui");

const ICON = "helpimage";
const TITLE = "Image du help";

const URL_REGEX = /^https?:\/\/\S+$/i;

// Message + lien + aperçu de l'image.
function withPreview(text, url) {
  const container = ui.notice(ICON, TITLE, text, url);
  ui.gallery(container, url);
  return container;
}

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
      return ui.send(
        message,
        current
          ? withPreview("L'image actuellement configurée pour `&help` est :", current)
          : ui.notice(ICON, TITLE, "Aucune image n'est actuellement configurée pour `&help`.")
      );
    }

    if (arg.toLowerCase() === "clear") {
      clearHelpImage();
      return ui.send(message, ui.notice(ICON, TITLE, "L'image de `&help` a été réinitialisée."));
    }

    if (!URL_REGEX.test(arg)) {
      return ui.send(
        message,
        ui.failure(ICON, TITLE, "Utilisation : `&helpimage <lien>` ou `&helpimage clear`.")
      );
    }

    setHelpImage(arg);

    return ui.send(message, withPreview("L'image de `&help` a été mise à jour :", arg));
  },
};
