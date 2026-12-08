// src/commands/sys.js
// &sys @user / &sys <id>   -> ajoute/retire l'utilisateur de la liste des Systems
// &sys                     -> affiche la liste des Systems (container paginé, 10 par page)
// Accès géré via src/utils/permissionsManager.js (défaut : System+,
// modifiable via &change sys <niveau>).
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const {
  getSystems,
  addSystem,
  removeSystem,
} = require("../utils/systemsManager");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { resolveUser } = require("../utils/resolveUser");
const ui = require("../utils/ui");

const ICON = "sys";
const TITLE = "Systems";
const PAGE_SIZE = 10;

function buildListContainer(systemIds, page, disableButtons = false) {
  const totalPages = Math.max(1, Math.ceil(systemIds.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageIds = systemIds.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const container = ui.panel(ICON, TITLE, ui.plural(systemIds.length, "System"));
  ui.separator(container);

  ui.addText(
    container,
    pageIds.length
      ? pageIds.map((id) => `<@${id}> · \`${id}\``).join("\n")
      : ui.quote("Aucun System pour le moment.")
  );

  ui.separator(container);
  ui.addText(
    container,
    `-# Page ${clamped + 1}/${totalPages} · ${ui.plural(systemIds.length, "entrée")}`
  );

  if (totalPages > 1) {
    container.addActionRowComponents(ui.pager("sys", clamped, totalPages, disableButtons));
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
      return ui.send(
        message,
        ui.failure(ICON, TITLE, "Les bots ne peuvent pas être ajoutés à la liste des Systems.")
      );
    }

    // --- Aucune cible valide : affichage de la liste paginée ---
    if (!target) {
      const systemIds = getSystems();
      const { container, totalPages } = buildListContainer(systemIds, 0);

      const sent = await ui.send(message, container);

      if (totalPages <= 1) return;

      const collector = sent.createMessageComponentCollector({
        time: 120000,
      });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== message.author.id) {
          return ui.notYours(interaction);
        }

        const [, direction, pageStr] = interaction.customId.split("_");
        const currentPage = parseInt(pageStr, 10);
        const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

        const { container: updatedContainer } = buildListContainer(
          getSystems(),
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
            getSystems(),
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
    const systemIds = getSystems();
    let content;

    if (systemIds.includes(target.id)) {
      removeSystem(target.id);
      content = `<@${target.id}> a été retiré de la liste des Systems.`;
    } else {
      addSystem(target.id);
      content = `<@${target.id}> a été ajouté à la liste des Systems.`;
    }

    return ui.send(message, ui.notice(ICON, TITLE, content));
  },
};
