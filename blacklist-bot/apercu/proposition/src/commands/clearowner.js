// src/commands/clearowner.js
// &clearowner -> demande une confirmation (boutons directement dans le
// container) avant de vider entièrement la liste des Owners. Action
// irréversible.
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change clearowner <niveau>).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { hasCommandAccess } = require("../utils/permissionsManager");
const { clearOwners } = require("../utils/ownersManager");
const { backupDataFile } = require("../utils/backupManager");
const ui = require("../utils/ui");

const ICON = "clearowner";
const TITLE = "Vider les Owners";

module.exports = {
  name: "clearowner",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   */
  async execute(message) {
    const authorId = message.author.id;
    if (!hasCommandAccess("clearowner", authorId)) return;

    const container = ui.panel(ICON, TITLE, "Action irréversible · confirmation valable 30 secondes");
    ui.separator(container);
    ui.addText(
      container,
      ui.quote("Cette action va vider **entièrement** la liste des Owners."),
      "Confirmer ?"
    );
    container.addActionRowComponents(ui.confirmRow("clearowner"));

    const sent = await ui.send(message, container);

    const collector = sent.createMessageComponentCollector({
      time: 30000,
      max: 1,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== authorId) {
        return ui.notYours(interaction);
      }

      if (interaction.customId === "clearowner_confirm") {
        // Sauvegarde datée de owners.json AVANT toute modification, malgré
        // la confirmation déjà demandée.
        backupDataFile("owners.json");
        clearOwners();

        await interaction.update(
          ui.payload(ui.notice(ICON, TITLE, "La liste des Owners a été entièrement vidée."))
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
