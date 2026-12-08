// src/commands/whitelist.js
// &whitelist @user / &whitelist <id>   -> ajoute/retire l'utilisateur de la liste des Whitelist
// &whitelist                           -> affiche la liste des Whitelist (container paginé, 10 par page)
// Accès géré via src/utils/permissionsManager.js (défaut : Systems et
// Owners, modifiable via &change wl <niveau>).

const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const {
  getWhitelist,
  addWhitelist,
  removeWhitelist,
} = require("../utils/whitelistManager");
const { resolveUser } = require("../utils/resolveUser");

const EMOJI_WHITELIST = process.env.EMOJI_WHITELIST || "✅"; // Emoji custom défini dans .env (ex: <:check:123456789012345678>)
const PAGE_SIZE = 10;

function buildListContainer(whitelistIds, page, disableButtons = false) {
  const totalPages = Math.max(1, Math.ceil(whitelistIds.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageIds = whitelistIds.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const container = new ContainerBuilder();

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`# ${EMOJI_WHITELIST} Liste des Whitelist`)
  );

  container.addSeparatorComponents(new SeparatorBuilder());

  const listContent = pageIds.length
    ? pageIds.map((id) => `<@${id}> - \`${id}\``).join("\n")
    : "*Aucun membre Whitelist pour le moment.*";

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(listContent)
  );

  container.addSeparatorComponents(new SeparatorBuilder());
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `-# Page ${clamped + 1}/${totalPages} - Entrées : ${whitelistIds.length}`
    )
  );

  if (totalPages > 1) {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`whitelist_prev_${clamped}`)
        .setEmoji("⬅️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped === 0),
      new ButtonBuilder()
        .setCustomId(`whitelist_next_${clamped}`)
        .setEmoji("➡️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped >= totalPages - 1)
    );
    container.addActionRowComponents(row);
  }

  return { container, totalPages, clamped };
}

module.exports = {
  name: "wl",
  aliases: ["whitelist"],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    const authorId = message.author.id;
    if (!hasCommandAccess("wl", authorId)) return;

    const { user: target, isBot } = await resolveUser(message, args);

    // --- La cible trouvée est un bot : refus explicite ---
    if (isBot) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "Les bots ne peuvent pas être ajoutés à la liste des Whitelist."
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // --- Aucune cible valide : affichage de la liste paginée ---
    if (!target) {
      const whitelistIds = getWhitelist();
      const { container, totalPages } = buildListContainer(whitelistIds, 0);

      const sent = await message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });

      if (totalPages <= 1) return;

      const collector = sent.createMessageComponentCollector({
        time: 120000,
      });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== authorId) {
          return interaction.reply({
            content: "Tu ne peux pas utiliser ces boutons.",
            ephemeral: true,
          });
        }

        const [, direction, pageStr] = interaction.customId.split("_");
        const currentPage = parseInt(pageStr, 10);
        const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

        const { container: updatedContainer } = buildListContainer(
          getWhitelist(),
          newPage
        );

        await interaction.update({
          components: [updatedContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      });

      collector.on("end", async (collected, reason) => {
        if (reason === "messageDelete") return;
        try {
          const lastPage = collected.size
            ? parseInt(collected.last().customId.split("_")[2], 10) +
              (collected.last().customId.split("_")[1] === "next" ? 1 : -1)
            : 0;
          const { container: disabledContainer } = buildListContainer(
            getWhitelist(),
            lastPage,
            true
          );
          await sent.edit({
            components: [disabledContainer],
            flags: MessageFlags.IsComponentsV2,
            allowedMentions: { parse: [] },
          });
        } catch {
          // Message probablement supprimé, on ignore
        }
      });

      return;
    }

    // --- Une cible valide (mention ou ID) : ajout ou retrait ---
    const whitelistIds = getWhitelist();
    let content;

    if (whitelistIds.includes(target.id)) {
      removeWhitelist(target.id);
      content = `<@${target.id}> a été retiré de la liste des Whitelist`;
    } else {
      addWhitelist(target.id);
      content = `<@${target.id}> a été ajouté à la liste des Whitelist`;
    }

    const container = new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(content)
    );

    return message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  },
};