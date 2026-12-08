// src/commands/setperm.js
// &setperm <commande> @user / &setperm <commande> <id>
//   -> bascule (ajoute ou retire) la permission INDIVIDUELLE d'utiliser
//      <commande> pour cet utilisateur précis, peu importe son niveau
//      (Whitelist / Owner / System / System+). Cumulatif avec les niveaux
//      gérés par &change : l'utilisateur garde l'accès si SOIT son niveau
//      suffit, SOIT une permission individuelle lui a été accordée ici.
// &setperm <commande>
//   -> affiche la liste des utilisateurs ayant une permission individuelle
//      pour cette commande.
//
// Réservée strictement au System+ (OWNER_ID), comme &change et &permreset.
// Commande elle-même verrouillée dans LOCKED_COMMANDS (voir
// permissionsManager.js) : impossible de reconfigurer son niveau via
// &change, ni d'accorder via &setperm l'accès à change / permreset /
// setperm elles-mêmes (sécurité anti-enfermement).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { isSystem } = require("../utils/systemsManager");
const { DEFAULT_LEVELS, LOCKED_COMMANDS } = require("../utils/permissionsManager");
const {
  getUsersForCommand,
  hasUserPermission,
  grantUserPermission,
  revokeUserPermission,
} = require("../utils/userPermissionsManager");
const { resolveUser } = require("../utils/resolveUser");
const ui = require("../utils/ui");

const ICON = "setperm";
const TITLE = "Permissions individuelles";

module.exports = {
  name: "setperm",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    if (!isSystem(message.author.id)) return;

    const [rawCommand] = args;

    if (!rawCommand) {
      return ui.send(
        message,
        ui.notice(
          ICON,
          TITLE,
          "Utilisation : `&setperm <commande> @utilisateur`",
          "-# Ex : `&setperm bl @user` (bascule l'accès individuel à `&bl` pour cette personne).",
          "-# `&setperm <commande>` seul affiche la liste des permissions individuelles pour cette commande."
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
          `La commande \`${commandName}\` ne peut pas recevoir de permission individuelle (verrouillée en System+).`
        )
      );
    }

    if (!(commandName in DEFAULT_LEVELS)) {
      return ui.send(message, ui.failure(ICON, TITLE, `Commande inconnue : \`${commandName}\`.`));
    }

    // --- Aucune cible : affiche la liste des permissions individuelles
    // actuelles pour cette commande ---
    const targetArgs = args.slice(1);
    if (!targetArgs.length && !message.mentions.users.size) {
      const users = getUsersForCommand(commandName);

      const container = ui.panel(
        ICON,
        TITLE,
        `\`&${commandName}\` · ${ui.plural(users.length, "personne")}`
      );
      ui.separator(container);
      ui.addText(
        container,
        users.length
          ? users.map((id) => `<@${id}> · \`${id}\``).join("\n")
          : ui.quote("Aucune permission individuelle accordée pour cette commande.")
      );

      return ui.send(message, container);
    }

    const { user: target, isBot } = await resolveUser(message, targetArgs);

    if (isBot) {
      return ui.send(
        message,
        ui.failure(ICON, TITLE, "Les bots ne peuvent pas recevoir de permission individuelle.")
      );
    }

    if (!target) {
      return ui.send(
        message,
        ui.notice(
          ICON,
          TITLE,
          "Utilisation : `&setperm <commande> @utilisateur` ou `&setperm <commande> <id>`."
        )
      );
    }

    // --- Bascule : accorde si absent, retire si déjà présent ---
    if (hasUserPermission(commandName, target.id)) {
      revokeUserPermission(commandName, target.id);
      return ui.send(
        message,
        ui.notice(
          ICON,
          TITLE,
          `La permission individuelle sur \`&${commandName}\` a été **retirée** à <@${target.id}>.`
        )
      );
    }

    grantUserPermission(commandName, target.id);
    return ui.send(
      message,
      ui.notice(
        ICON,
        TITLE,
        `<@${target.id}> peut désormais utiliser \`&${commandName}\` en permission individuelle, peu importe son niveau.`
      )
    );
  },
};
