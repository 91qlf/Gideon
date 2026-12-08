// src/commands/stopbl.js
// &stopbl <durée>  -> bloque temporairement TOUS les ajouts ET retraits de
//   la Blacklist (&bl, &blsys ET &unbl) pour tout le monde, SAUF les
//   Systems (systems.json) et le System+ (OWNER_ID), pendant la durée
//   indiquée.
//   Ex : &stopbl 1h, &stopbl 30m, &stopbl 1h30m, &stopbl 2d
// &stopbl off       -> désactive le blocage immédiatement (alias : cancel,
//   stop, 0)
// &stopbl           -> affiche l'état actuel du blocage
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change stopbl <niveau>).
// Voir src/utils/stopblManager.js (persistance) et src/utils/duration.js
// (parsing de la durée). Le blocage lui-même est vérifié directement dans
// &bl, &blsys et &unbl avant toute action.
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { hasCommandAccess } = require("../utils/permissionsManager");
const { parseDuration } = require("../utils/duration");
const {
  setStopBl,
  clearStopBl,
  getStopBlUntil,
} = require("../utils/stopblManager");
const ui = require("../utils/ui");

const ICON = "stopbl";
const TITLE = "Blocage de la blacklist";

// "<date complète> · <dans X heures>"
function untilText(until) {
  const ts = Math.floor(until / 1000);
  return `<t:${ts}:F> · <t:${ts}:R>`;
}

module.exports = {
  name: "stopbl",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    if (!hasCommandAccess("stopbl", message.author.id)) return;

    const [arg] = args;

    // --- Aucun argument : affiche l'état actuel du blocage ---
    if (!arg) {
      const until = getStopBlUntil();
      return ui.send(
        message,
        until
          ? ui.notice(
              ICON,
              TITLE,
              "Les ajouts et retraits de la Blacklist sont actuellement bloqués (réservé aux Systems et System+).",
              ui.field("Fin du blocage", untilText(until))
            )
          : ui.notice(
              ICON,
              TITLE,
              "Aucun blocage n'est actuellement actif.",
              ui.field("Utilisation", "`&stopbl <durée>` · ex : `&stopbl 1h`, `&stopbl 30m`")
            )
      );
    }

    // --- Désactivation manuelle du blocage ---
    if (["off", "cancel", "stop", "0"].includes(arg.toLowerCase())) {
      const wasActive = getStopBlUntil() !== null;
      clearStopBl();
      return ui.send(
        message,
        ui.notice(
          ICON,
          TITLE,
          wasActive
            ? "Le blocage des ajouts et retraits de la Blacklist a été désactivé."
            : "Aucun blocage n'était actif."
        )
      );
    }

    // --- Activation avec une durée (ex : 1h, 30m, 1h30m, 2d) ---
    const durationMs = parseDuration(arg);
    if (!durationMs) {
      return ui.send(
        message,
        ui.failure(
          ICON,
          TITLE,
          "Durée invalide. Utilisation : `&stopbl <durée>` (ex : `&stopbl 1h`, `&stopbl 30m`, `&stopbl 1h30m`).\nUtilise `&stopbl off` pour désactiver un blocage en cours."
        )
      );
    }

    const until = Date.now() + durationMs;
    setStopBl(until, message.author.id);

    return ui.send(
      message,
      ui.notice(
        ICON,
        TITLE,
        "Les ajouts et retraits de la Blacklist sont désormais bloqués pour tout le monde (sauf Systems et System+).",
        ui.field("Jusqu'au", untilText(until))
      )
    );
  },
};
