// src/utils/ui.js
// Style visuel commun à toutes les réponses du bot (Components V2), dans le
// genre de Looks :
//
//   # <icône> Titre                  titre avec l'icône de la commande
//   -# sous-titre                    petit texte gris (optionnel)
//   ─────────────                    séparateur
//   > description                    citation grise
//   **Libellé**                      champs : libellé en gras,
//   valeur                           valeur à la ligne
//   ─────────────
//   [ boutons gris avec icône ]
//
// Ce fichier ne contient QUE de la mise en forme : aucune logique du bot.

const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { emoji, emojiData } = require("./emojis");

const text = (content) => new TextDisplayBuilder().setContent(content);

// "> " devant chaque ligne : citation grise.
function quote(content) {
  return String(content)
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
}

// Champ : libellé en gras, valeur à la ligne.
function field(label, value) {
  return `**${label}**\n${value}`;
}

// "1 entrée" / "3 entrées"
function plural(count, word) {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
}

// Icône d'erreur devant un message de refus.
function errorLine(content) {
  const icon = emoji("ui_error");
  return icon ? `${icon} ${content}` : content;
}

function heading(icon, title, subtitle) {
  const e = icon ? emoji(icon) : "";
  return `# ${e ? `${e} ` : ""}${title}${subtitle ? `\n-# ${subtitle}` : ""}`;
}

// Container qui commence par le titre. Avec thumbnailUrl : vignette à
// droite (ex : l'avatar de la personne concernée) et sideText affiché sous
// le titre, à gauche de la vignette.
function panel(icon, title, subtitle, thumbnailUrl, sideText) {
  const container = new ContainerBuilder();
  if (thumbnailUrl) {
    const section = new SectionBuilder()
      .addTextDisplayComponents(text(heading(icon, title, subtitle)))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(thumbnailUrl));
    if (sideText) section.addTextDisplayComponents(text(sideText));
    container.addSectionComponents(section);
  } else {
    container.addTextDisplayComponents(text(heading(icon, title, subtitle)));
  }
  return container;
}

function separator(container) {
  return container.addSeparatorComponents(new SeparatorBuilder());
}

// Ajoute un bloc de texte (les morceaux vides sont ignorés).
function addText(container, ...parts) {
  const content = parts.filter(Boolean).join("\n");
  if (content) container.addTextDisplayComponents(text(content));
  return container;
}

function gallery(container, url) {
  return container.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(url))
  );
}

// Réponse courte : titre, séparateur, message en citation (+ champs).
function notice(icon, title, message, ...extra) {
  const container = panel(icon, title);
  separator(container);
  return addText(container, quote(message), ...extra);
}

// Refus / erreur : même chose, avec l'icône d'erreur devant le message.
function failure(icon, title, message, ...extra) {
  return notice(icon, title, errorLine(message), ...extra);
}

// Icône sur un bouton ; si l'emoji n'existe pas, texte de secours.
function setIcon(button, icon, fallbackLabel) {
  const e = emojiData(icon);
  if (e) button.setEmoji({ id: e.id, name: e.name, animated: e.animated });
  else if (fallbackLabel) button.setLabel(fallbackLabel);
  return button;
}

// Boutons de pagination gris ‹ › (mêmes customId qu'avant).
function pager(prefix, page, totalPages, disabled = false) {
  return new ActionRowBuilder().addComponents(
    setIcon(
      new ButtonBuilder()
        .setCustomId(`${prefix}_prev_${page}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(disabled || page === 0),
      "ui_prev",
      "‹"
    ),
    setIcon(
      new ButtonBuilder()
        .setCustomId(`${prefix}_next_${page}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(disabled || page >= totalPages - 1),
      "ui_next",
      "›"
    )
  );
}

// Confirmer (rouge : action irréversible) / Annuler (gris).
function confirmRow(prefix) {
  return new ActionRowBuilder().addComponents(
    setIcon(
      new ButtonBuilder()
        .setCustomId(`${prefix}_confirm`)
        .setLabel("Confirmer")
        .setStyle(ButtonStyle.Danger),
      "ui_check"
    ),
    setIcon(
      new ButtonBuilder()
        .setCustomId(`${prefix}_cancel`)
        .setLabel("Annuler")
        .setStyle(ButtonStyle.Secondary),
      "ui_cross"
    )
  );
}

function payload(container, extra = {}) {
  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
    ...extra,
  };
}

function send(message, container) {
  return message.channel.send(payload(container));
}

// Petit container d'une seule ligne, avec l'icône d'erreur.
function alert(content) {
  return new ContainerBuilder().addTextDisplayComponents(text(errorLine(content)));
}

// Réponse visible seulement par la personne qui clique sur des boutons
// qui ne sont pas les siens.
function notYours(interaction) {
  return interaction.reply({
    components: [alert("Tu ne peux pas utiliser ces boutons.")],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    allowedMentions: { parse: [] },
  });
}

module.exports = {
  quote,
  field,
  plural,
  errorLine,
  heading,
  panel,
  separator,
  addText,
  gallery,
  notice,
  failure,
  alert,
  setIcon,
  pager,
  confirmRow,
  payload,
  send,
  notYours,
};
