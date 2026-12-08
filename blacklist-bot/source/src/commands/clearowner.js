// src/commands/clearowner.js
// &clearowner -> demande une confirmation (boutons directement dans le
// container) avant de vider entièrement la liste des Owners. Action
// irréversible.
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change clearowner <niveau>).

const {
  ContainerBuilder,
  TextDisplayBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { clearOwners } = require("../utils/ownersManager");
const { backupDataFile } = require("../utils/backupManager");

module.exports = {
  name: "clearowner",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   */
  async execute(message) {
    const authorId = message.author.id;
    if (!hasCommandAccess("clearowner", authorId)) return;

    const confirmRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("clearowner_confirm")
        .setLabel("Confirmer")
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId("clearowner_cancel")
        .setLabel("Annuler")
        .setStyle(ButtonStyle.Secondary)
    );

    const container = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "**Cette action va vider entièrement la liste des Owners.**\nCette action est irréversible. Confirmer ?"
        )
      )
      .addActionRowComponents(confirmRow);

    const sent = await message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });

    const collector = sent.createMessageComponentCollector({
      time: 30000,
      max: 1,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== authorId) {
        return interaction.reply({
          content: "Tu ne peux pas utiliser ces boutons.",
          ephemeral: true,
        });
      }

      if (interaction.customId === "clearowner_confirm") {
        // Sauvegarde datée de owners.json AVANT toute modification, malgré
        // la confirmation déjà demandée.
        backupDataFile("owners.json");
        clearOwners();

        const doneContainer = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            "La liste des Owners a été entièrement vidée."
          )
        );

        await interaction.update({
          components: [doneContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      } else {
        const cancelContainer = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent("Suppression annulée.")
        );

        await interaction.update({
          components: [cancelContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      }
    });

    collector.on("end", async (collected) => {
      if (collected.size > 0) return; // déjà géré dans "collect"
      try {
        const expiredContainer = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            "Confirmation expirée, aucune suppression effectuée."
          )
        );
        await sent.edit({
          components: [expiredContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      } catch {
        // Message probablement supprimé, on ignore
      }
    });
  },
};