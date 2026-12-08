// src/commands/help.js — VARIANTE « menu » (façon Looks)
//
// Pour l'utiliser : remplacer src/commands/help.js par ce fichier.
//
// &help affiche d'abord un accueil (catégories + nombre de commandes), puis
// un menu déroulant permet d'ouvrir une catégorie pour voir ses commandes.
// Mêmes commandes, même filtrage par niveau d'accès (&change, &setperm…)
// que la version de base : seule la navigation change. Le menu reste
// utilisable 2 minutes, uniquement par la personne qui a fait &help.
//
// Pour ajouter une commande : compléter buildCommandTable() dans
// src/utils/commandTable.js.

const {
  ActionRowBuilder,
  ComponentType,
  ContainerBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require("discord.js");
const { getOwnerIds } = require("../utils/systemsManager");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getUserLevel, levelLabel } = require("../utils/permissionLevels");
const { getHelpImage } = require("../utils/configManager");
const { CATEGORIES, buildCommandTable } = require("../utils/commandTable");
const { emoji, emojiData } = require("../utils/emojis");
const ui = require("../utils/ui");

const MENU_ID = "help_menu";
const HOME = "accueil";

// Icône de chaque catégorie dans le menu et dans son titre.
const CATEGORY_ICONS = {
  blacklist: "bl",
  consultation: "ui_search",
  acces: "wl",
  reset: "permreset",
  config: "change",
};

function accessibleCommands(userId) {
  return buildCommandTable().filter((cmd) => cmd.hasAccess(userId));
}

function menuRow(categories, counts, view, disabled) {
  const option = (value, label, description, icon) => {
    const opt = new StringSelectMenuOptionBuilder()
      .setValue(value)
      .setLabel(label)
      .setDefault(view === value);
    if (description) opt.setDescription(description);
    const e = emojiData(icon);
    if (e) opt.setEmoji({ id: e.id, name: e.name, animated: e.animated });
    return opt;
  };

  const menu = new StringSelectMenuBuilder()
    .setCustomId(MENU_ID)
    .setPlaceholder("Choisis une catégorie…")
    .setDisabled(disabled)
    .addOptions(
      option(HOME, "Accueil", "Toutes les catégories", "ui_home"),
      ...categories.map((c) =>
        option(c.id, c.label, ui.plural(counts[c.id], "commande"), CATEGORY_ICONS[c.id])
      )
    );

  return new ActionRowBuilder().addComponents(menu);
}

function buildView(userId, prefix, view, disabled = false) {
  const commands = accessibleCommands(userId);
  const counts = {};
  for (const cmd of commands) counts[cmd.category] = (counts[cmd.category] || 0) + 1;
  const categories = CATEGORIES.filter((c) => counts[c.id]);
  const level = levelLabel(getUserLevel(userId));

  const category = categories.find((c) => c.id === view);
  const container = new ContainerBuilder();

  if (!category) {
    // --- Accueil ---
    const imageUrl = getHelpImage();
    if (imageUrl) ui.gallery(container, imageUrl);

    ui.addText(
      container,
      ui.heading(
        "help",
        "Help",
        `${ui.plural(commands.length, "commande")} disponible${commands.length > 1 ? "s" : ""} pour toi · niveau d'accès \`${level}\` (préfixe \`${prefix}\`)`
      )
    );
    ui.separator(container);
    for (const c of categories) {
      ui.addText(container, `**${c.label}**`, ui.plural(counts[c.id], "commande"));
    }
    const ownerId = getOwnerIds()[0];
    ui.addText(container, `-# Made by ${ownerId ? `<@${ownerId}>` : "Inconnu"}`);
  } else {
    // --- Une catégorie ---
    ui.addText(
      container,
      ui.heading(CATEGORY_ICONS[category.id], category.label, ui.plural(counts[category.id], "commande"))
    );
    ui.separator(container);
    for (const cmd of commands.filter((c) => c.category === category.id)) {
      const icon = emoji(cmd.name);
      ui.addText(container, `${icon ? `${icon} ` : ""}**${prefix}${cmd.name}**`, cmd.description);
    }
  }

  ui.separator(container);
  container.addActionRowComponents(menuRow(categories, counts, category ? category.id : HOME, disabled));
  return container;
}

module.exports = {
  name: "help",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   * @param {import("discord.js").Client} client
   */
  async execute(message, args, client) {
    const authorId = message.author.id;
    if (!hasCommandAccess("help", authorId)) return;

    const prefix = client.prefix || "&";
    let view = HOME;

    const sent = await ui.send(message, buildView(authorId, prefix, view));

    const collector = sent.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 120000,
    });

    collector.on("collect", async (interaction) => {
      if (interaction.user.id !== authorId) {
        return ui.notYours(interaction);
      }
      view = interaction.values[0];
      await interaction.update(ui.payload(buildView(authorId, prefix, view)));
    });

    collector.on("end", async (collected, reason) => {
      if (reason === "messageDelete") return;
      try {
        await sent.edit(ui.payload(buildView(authorId, prefix, view, true)));
      } catch {
        // Message probablement supprimé, on ignore
      }
    });
  },
};
