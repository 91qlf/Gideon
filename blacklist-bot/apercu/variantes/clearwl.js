// src/commands/clearwl.js — CORRECTION PROPOSÉE (optionnelle)
//
// Dans le bot actuel, src/commands/clearwl.js est une copie de help.js
// (name: "help") : &clearwl ne fait donc rien du tout. Ce fichier est la
// commande telle qu'elle devrait être, construite exactement comme
// &clearowner et &clearsys. Pour l'utiliser : remplacer
// src/commands/clearwl.js par ce fichier.
//
// &clearwl -> demande une confirmation (boutons directement dans le
// container) avant de vider entièrement la Whitelist. Action irréversible.
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change clearwl <niveau>).

const { hasCommandAccess } = require("../utils/permissionsManager");
const { clearWhitelist } = require("../utils/whitelistManager");
const { backupDataFile } = require("../utils/backupManager");
const ui = require("../utils/ui");

const ICON = "clearwl";
const TITLE = "Vider la Whitelist";

module.exports = {
  name: "clearwl",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   */
  async execute(message) {
    const authorId = message.author.id;
    if (!hasCommandAccess("clearwl", authorId)) return;

    const container = ui.panel(ICON, TITLE, "Action irréversible · confirmation valable 30 secondes");
    ui.separator(container);
    ui.addText(
      container,
      ui.quote("Cette action va vider **entièrement** la Whitelist."),
      "Confirmer ?"
    );
    container.addActionRowComponents(ui.confirmRow("clearwl"));

    const sent = await ui.send(message, container);

    const collector = sent.createMessageComponentCollector({
      time: 30000,
      max: 1,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== authorId) {
        return ui.notYours(interaction);
      }

      if (interaction.customId === "clearwl_confirm") {
        // Sauvegarde datée de whitelist.json AVANT toute modification.
        backupDataFile("whitelist.json");
        clearWhitelist();

        await interaction.update(
          ui.payload(ui.notice(ICON, TITLE, "La Whitelist a été entièrement vidée."))
        );
      } else {
        await interaction.update(ui.payload(ui.notice(ICON, TITLE, "Suppression annulée.")));
      }
    });

    collector.on("end", async (collected) => {
      if (collected.size > 0) return; // déjà géré dans "collect"
      try {
        await sent.edit(
          ui.payload(ui.notice(ICON, TITLE, "Confirmation expirée, aucune suppression effectuée."))
        );
      } catch {
        // Message probablement supprimé, on ignore
      }
    });
  },
};
