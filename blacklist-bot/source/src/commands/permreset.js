// src/commands/permreset.js
// &permreset -> réinitialise toutes les permissions modifiées via &change
// à leur niveau d'accès par défaut (celui d'origine du bot).
// Réservée strictement au System+ (OWNER_ID).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { isSystem } = require("../utils/systemsManager");
const { resetOverrides, getOverrides } = require("../utils/permissionsManager");
const ui = require("../utils/ui");

module.exports = {
  name: "permreset",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   */
  async execute(message) {
    if (!isSystem(message.author.id)) return;

    const hadOverrides = Object.keys(getOverrides()).length > 0;
    resetOverrides();

    return ui.send(
      message,
      ui.notice(
        "permreset",
        "Reset des permissions",
        hadOverrides
          ? "Toutes les permissions des commandes ont été réinitialisées à leur niveau par défaut."
          : "Aucune permission n'était modifiée, rien à réinitialiser."
      )
    );
  },
};
