// src/commands/permreset.js
// &permreset -> réinitialise toutes les permissions modifiées via &change
// à leur niveau d'accès par défaut (celui d'origine du bot).
// Réservée strictement au System+ (OWNER_ID).

const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require("discord.js");
const { isSystem } = require("../utils/systemsManager");
const { resetOverrides, getOverrides } = require("../utils/permissionsManager");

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

    const container = new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        hadOverrides
          ? "Toutes les permissions des commandes ont été réinitialisées à leur niveau par défaut."
          : "Aucune permission n'était modifiée, rien à réinitialiser."
      )
    );

    return message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  },
};