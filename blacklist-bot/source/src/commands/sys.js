// src/commands/sys.js
// &sys @user / &sys <id>   -> ajoute/retire l'utilisateur de la liste des Systems
// &sys                     -> affiche la liste des Systems (container paginé, 10 par page)
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change sys <niveau>).

const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const {
  getSystems,
  addSystem,
  removeSystem,
} = require("../utils/systemsManager");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { resolveUser } = require("../utils/resolveUser");

const EMOJI_LIST = process.env.EMOJI_LIST || "📜"; // Emoji custom défini dans .env (ex: <:list:123456789012345678>)
const PAGE_SIZE = 10;

function buildListContainer(systemIds, page, disableButtons = false) {
  const totalPages = Math.max(1, Math.ceil(systemIds.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageIds = systemIds.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const container = new ContainerBuilder();

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`# ${EMOJI_LIST} Liste des Systems`)
  );

  container.addSeparatorComponents(new SeparatorBuilder());

  const listContent = pageIds.length
    ? pageIds.map((id) => `<@${id}> - \`${id}\``).join("\n")
    : "*Aucun System pour le moment.*";

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(listContent)
  );

  container.addSeparatorComponents(new SeparatorBuilder());
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `-# Page ${clamped + 1}/${totalPages} - Entrées : ${systemIds.length}`
    )
  );

  if (totalPages > 1) {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`sys_prev_${clamped}`)
        .setEmoji("⬅️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped === 0),
      new ButtonBuilder()
        .setCustomId(`sys_next_${clamped}`)
        .setEmoji("➡️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped >= totalPages - 1)
    );
    container.addActionRowComponents(row);
  }

  return { container, totalPages, clamped };
}

module.exports = {
  name: "sys",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    if (!hasCommandAccess("sys", message.author.id)) return;

    const { user: target, isBot } = await resolveUser(message, args);

    // --- La cible trouvée est un bot : refus explicite ---
    if (isBot) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "Les bots ne peuvent pas être ajoutés à la liste des Systems."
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
      const systemIds = getSystems();
      const { container, totalPages } = buildListContainer(systemIds, 0);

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
        if (interaction.user.id !== message.author.id) {
          return interaction.reply({
            content: "Tu ne peux pas utiliser ces boutons.",
            ephemeral: true,
          });
        }

        const [, direction, pageStr] = interaction.customId.split("_");
        const currentPage = parseInt(pageStr, 10);
        const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

        const { container: updatedContainer } = buildListContainer(
          getSystems(),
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
            getSystems(),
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
    const systemIds = getSystems();
    let content;

    if (systemIds.includes(target.id)) {
      removeSystem(target.id);
      content = `<@${target.id}> a été retiré de la liste des Systems`;
    } else {
      addSystem(target.id);
      content = `<@${target.id}> a été ajouté à la liste des Systems`;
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