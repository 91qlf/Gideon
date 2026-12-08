// src/commands/change.js
// &change <commande> <niveau>
// Modifie le niveau d'accès minimum requis pour une commande du bot.
// Ex : &change bl wl  -> &bl devient accessible dès la Whitelist.
// Niveaux acceptés : wl/whitelist, owner, sys/system, system+/systemplus
// Réservée strictement au System+ (OWNER_ID). &change et &permreset ne sont
// jamais modifiables elles-mêmes (voir LOCKED_COMMANDS).

const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require("discord.js");
const { isSystem } = require("../utils/systemsManager");
const {
  DEFAULT_LEVELS,
  LOCKED_COMMANDS,
  setOverride,
} = require("../utils/permissionsManager");
const { parseLevel, levelLabel } = require("../utils/permissionLevels");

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

module.exports = {
  name: "change",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    if (!isSystem(message.author.id)) return;

    const [rawCommand, rawLevel] = args;

    if (!rawCommand || !rawLevel) {
      return reply(
        message,
        "Utilisation : `&change <commande> <niveau>`\n" +
          "Niveaux disponibles : `wl`, `owner`, `sys`, `system+`\n" +
          "Ex : `&change bl wl`"
      );
    }

    const commandName = rawCommand.toLowerCase();

    if (LOCKED_COMMANDS.has(commandName)) {
      return reply(
        message,
        `La commande \`${commandName}\` ne peut pas être reconfigurée (verrouillée en System+).`
      );
    }

    if (!(commandName in DEFAULT_LEVELS)) {
      return reply(message, `Commande inconnue : \`${commandName}\`.`);
    }

    const level = parseLevel(rawLevel);
    if (!level) {
      return reply(
        message,
        "Niveau invalide. Niveaux disponibles : `wl`, `owner`, `sys`, `system+`."
      );
    }

    setOverride(commandName, level);

    return reply(
      message,
      `La commande \`&${commandName}\` est désormais accessible dès le niveau **${levelLabel(level)}**.`
    );
  },
};