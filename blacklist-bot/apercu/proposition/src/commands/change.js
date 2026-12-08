// src/commands/change.js
// &change <commande> <niveau>
// Modifie le niveau d'accès minimum requis pour une commande du bot.
// Ex : &change bl wl  -> &bl devient accessible dès la Whitelist.
// Niveaux acceptés : wl/whitelist, owner, sys/system, system+/systemplus
// Réservée strictement au System+ (OWNER_ID). &change et &permreset ne sont
// jamais modifiables elles-mêmes (voir LOCKED_COMMANDS).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { isSystem } = require("../utils/systemsManager");
const {
  DEFAULT_LEVELS,
  LOCKED_COMMANDS,
  setOverride,
} = require("../utils/permissionsManager");
const { parseLevel, levelLabel } = require("../utils/permissionLevels");
const ui = require("../utils/ui");

const ICON = "change";
const TITLE = "Niveaux d'accès";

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
      return ui.send(
        message,
        ui.notice(
          ICON,
          TITLE,
          "Utilisation : `&change <commande> <niveau>`",
          ui.field("Niveaux disponibles", "`wl` · `owner` · `sys` · `system+`"),
          "-# Ex : `&change bl wl`"
        )
      );
    }

    const commandName = rawCommand.toLowerCase();

    if (LOCKED_COMMANDS.has(commandName)) {
      return ui.send(
        message,
        ui.failure(
          ICON,
          TITLE,
          `La commande \`${commandName}\` ne peut pas être reconfigurée (verrouillée en System+).`
        )
      );
    }

    if (!(commandName in DEFAULT_LEVELS)) {
      return ui.send(message, ui.failure(ICON, TITLE, `Commande inconnue : \`${commandName}\`.`));
    }

    const level = parseLevel(rawLevel);
    if (!level) {
      return ui.send(
        message,
        ui.failure(
          ICON,
          TITLE,
          "Niveau invalide. Niveaux disponibles : `wl`, `owner`, `sys`, `system+`."
        )
      );
    }

    setOverride(commandName, level);

    return ui.send(
      message,
      ui.notice(
        ICON,
        TITLE,
        `La commande \`&${commandName}\` est désormais accessible dès le niveau **${levelLabel(level)}**.`
      )
    );
  },
};
