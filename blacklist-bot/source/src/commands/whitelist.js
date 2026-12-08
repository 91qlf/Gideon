// src/commands/whitelist.js
// &whitelist @user / &whitelist <id>   -> ajoute/retire l'utilisateur de la liste des Whitelist
// &whitelist                           -> affiche la liste des Whitelist (container paginé, 10 par page)
// Accès géré via src/utils/permissionsManager.js (défaut : Systems et
// Owners, modifiable via &change wl <niveau>).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { hasCommandAccess } = require("../utils/permissionsManager");
const {
  getWhitelist,
  addWhitelist,
  removeWhitelist,
} = require("../utils/whitelistManager");
const { resolveUser } = require("../utils/resolveUser");
const ui = require("../utils/ui");

const ICON = "wl";
const TITLE = "Whitelist";
const PAGE_SIZE = 10;

function buildListContainer(whitelistIds, page, disableButtons = false) {
  const totalPages = Math.max(1, Math.ceil(whitelistIds.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageIds = whitelistIds.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const container = ui.panel(ICON, TITLE, `${ui.plural(whitelistIds.length, "membre")} dans la whitelist`);
  ui.separator(container);

  ui.addText(
    container,
    pageIds.length
      ? pageIds.map((id) => `<@${id}> · \`${id}\``).join("\n")
      : ui.quote("Aucun membre Whitelist pour le moment.")
  );

  ui.separator(container);
  ui.addText(
    container,
    `-# Page ${clamped + 1}/${totalPages} · ${ui.plural(whitelistIds.length, "entrée")}`
  );

  if (totalPages > 1) {
    container.addActionRowComponents(ui.pager("whitelist", clamped, totalPages, disableButtons));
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
      return ui.send(
        message,
        ui.failure(ICON, TITLE, "Les bots ne peuvent pas être ajoutés à la liste des Whitelist.")
      );
    }

    // --- Aucune cible valide : affichage de la liste paginée ---
    if (!target) {
      const whitelistIds = getWhitelist();
      const { container, totalPages } = buildListContainer(whitelistIds, 0);

      const sent = await ui.send(message, container);

      if (totalPages <= 1) return;

      const collector = sent.createMessageComponentCollector({
        time: 120000,
      });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== authorId) {
          return ui.notYours(interaction);
        }

        const [, direction, pageStr] = interaction.customId.split("_");
        const currentPage = parseInt(pageStr, 10);
        const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

        const { container: updatedContainer } = buildListContainer(
          getWhitelist(),
          newPage
        );

        await interaction.update(ui.payload(updatedContainer));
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
          await sent.edit(ui.payload(disabledContainer));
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
      content = `<@${target.id}> a été retiré de la liste des Whitelist.`;
    } else {
      addWhitelist(target.id);
      content = `<@${target.id}> a été ajouté à la liste des Whitelist.`;
    }

    return ui.send(message, ui.notice(ICON, TITLE, content));
  },
};
