// src/commands/clearinfo.js
// &clearinfo @user / &clearinfo <id>
//   -> demande une confirmation (boutons directement dans le container)
//      avant de supprimer définitivement tout l'historique des blacklists
//      (visible via &info) d'un utilisateur précis. N'affecte PAS son
//      statut de blacklist actuel (blacklist.json / &bl / &blsys / &unbl) :
//      ça ne touche que l'historique. Action irréversible.
// &clearinfo all
//   -> même chose mais pour TOUT LE MONDE (remplace l'ancienne commande
//      &clearallinfo, désormais fusionnée ici).
// Une sauvegarde datée de blacklistHistory.json est faite avant toute
// suppression (voir src/utils/backupManager.js).
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change clearinfo <niveau> — s'applique aux deux usages,
// individuel et "all").
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { hasCommandAccess } = require("../utils/permissionsManager");
const {
  getUserHistory,
  clearUserHistory,
  clearAllHistory,
} = require("../utils/blacklistHistoryManager");
const { backupDataFile } = require("../utils/backupManager");
const { resolveUser } = require("../utils/resolveUser");
const ui = require("../utils/ui");

const ICON = "clearinfo";
const TITLE = "Vider l'historique";

// Container de confirmation : titre, avertissement, boutons.
function confirmContainer(prefix, warning) {
  const container = ui.panel(ICON, TITLE, "Action irréversible · confirmation valable 30 secondes");
  ui.separator(container);
  ui.addText(container, ui.quote(warning), "Confirmer ?");
  container.addActionRowComponents(ui.confirmRow(prefix));
  return container;
}

module.exports = {
  name: "clearinfo",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    const authorId = message.author.id;
    if (!hasCommandAccess("clearinfo", authorId)) return;

    // --- &clearinfo all : supprime l'historique de TOUT LE MONDE
    // (ancien comportement de &clearallinfo) ---
    if (args[0] && args[0].toLowerCase() === "all") {
      const sent = await ui.send(
        message,
        confirmContainer(
          "clearinfo_all",
          "Cette action va supprimer définitivement l'historique des blacklists (`&info`) de **TOUT LE MONDE**."
        )
      );

      const collector = sent.createMessageComponentCollector({
        time: 30000,
        max: 1,
      });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== authorId) {
          return ui.notYours(interaction);
        }

        if (interaction.customId === "clearinfo_all_confirm") {
          // Sauvegarde datée de blacklistHistory.json AVANT toute
          // modification, malgré la confirmation déjà demandée.
          backupDataFile("blacklistHistory.json");
          clearAllHistory();

          await interaction.update(
            ui.payload(
              ui.notice(
                ICON,
                TITLE,
                "L'historique des blacklists de tout le monde a été entièrement supprimé."
              )
            )
          );
        } else {
          await interaction.update(
            ui.payload(ui.notice(ICON, TITLE, "Suppression annulée."))
          );
        }
      });

      collector.on("end", async (collected) => {
        if (collected.size > 0) return; // déjà géré dans "collect"
        try {
          await sent.edit(
            ui.payload(
              ui.notice(ICON, TITLE, "Confirmation expirée, aucune suppression effectuée.")
            )
          );
        } catch {
          // Message probablement supprimé, on ignore
        }
      });

      return;
    }

    // --- &clearinfo @user / <id> : comportement individuel d'origine ---
    const { user: target } = await resolveUser(message, args);

    if (!target) {
      return ui.send(
        message,
        ui.notice(
          ICON,
          TITLE,
          "Utilisation : `&clearinfo @utilisateur` ou `&clearinfo <id>`.\nUtilise `&clearinfo all` pour supprimer l'historique de tout le monde."
        )
      );
    }

    const existing = getUserHistory(target.id);
    if (!existing.length) {
      return ui.send(
        message,
        ui.notice(ICON, TITLE, `<@${target.id}> n'a aucun historique de blacklist enregistré.`)
      );
    }

    const sent = await ui.send(
      message,
      confirmContainer(
        "clearinfo",
        `Cette action va supprimer définitivement l'historique des blacklists (\`&info\`) de <@${target.id}> (**${ui.plural(existing.length, "entrée")}**).`
      )
    );

    const collector = sent.createMessageComponentCollector({
      time: 30000,
      max: 1,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== authorId) {
        return ui.notYours(interaction);
      }

      if (interaction.customId === "clearinfo_confirm") {
        // Sauvegarde datée de blacklistHistory.json AVANT toute
        // modification, malgré la confirmation déjà demandée.
        backupDataFile("blacklistHistory.json");
        clearUserHistory(target.id);

        await interaction.update(
          ui.payload(
            ui.notice(
              ICON,
              TITLE,
              `L'historique des blacklists (\`&info\`) de <@${target.id}> a été entièrement supprimé.`
            )
          )
        );
      } else {
        await interaction.update(
          ui.payload(ui.notice(ICON, TITLE, "Suppression annulée."))
        );
      }
    });

    collector.on("end", async (collected) => {
      if (collected.size > 0) return; // déjà géré dans "collect"
      try {
        await sent.edit(
          ui.payload(
            ui.notice(ICON, TITLE, "Confirmation expirée, aucune suppression effectuée.")
          )
        );
      } catch {
        // Message probablement supprimé, on ignore
      }
    });
  },
};
