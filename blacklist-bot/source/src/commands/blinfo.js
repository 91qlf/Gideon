// src/commands/blinfo.js
// &blinfo <id> / &blinfo @user
// Affiche les informations de la Blacklist pour un utilisateur, sous forme
// de container (Components V2), avec l'avatar de la cible en vignette.
// Ne fonctionne que si la cible est effectivement dans la Blacklist.
// Accès géré via src/utils/permissionsManager.js (défaut : Whitelist et
// au-dessus, modifiable via &change blinfo <niveau>).

const {
  ContainerBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  TextDisplayBuilder,
  MessageFlags,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getBlacklistEntry } = require("../utils/blacklistManager");
const { resolveUser } = require("../utils/resolveUser");

// Envoie un container d'erreur simple : pas de titre, juste une ligne
// avec l'emoji ❌ entre backticks, suivi du message.
function sendError(message, text) {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`\`❌\` ${text}`)
  );
  return message.channel.send({
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

module.exports = {
  name: "blinfo",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    if (!hasCommandAccess("blinfo", message.author.id)) return;

    const { user: target, isBot } = await resolveUser(message, args);
    if (isBot) {
      return sendError(message, "Les bots ne peuvent pas figurer dans la Blacklist.");
    }
    if (!target) {
      return sendError(message, "Merci d'indiquer l'ID ou de mentionner l'utilisateur à vérifier.");
    }

    const entry = getBlacklistEntry(target.id);

    // La cible doit être blacklist pour que la commande fonctionne.
    if (!entry) {
      return sendError(message, `<@${target.id}> ne figure pas dans la Blacklist.`);
    }

    const authorMention = entry.addedBy
      ? `<@${entry.addedBy}>${entry.addedByUsername ? ` (${entry.addedByUsername})` : ""}`
      : "Inconnu";
    const dateStr = entry.addedAt
      ? `<t:${Math.floor(entry.addedAt / 1000)}:F>`
      : "Inconnue";
    const reason = entry.reason || "Aucune raison spécifiée.";

    const infoLines = [
      `**Utilisateur sur la blacklist :** <@${target.id}>`,
      `**ID :** ${target.id}`,
      `**Tag :** ${target.username}`,
    ];
    if (entry.type === "system") {
      infoLines.push("**Type :** Blacklist système");
    }
    infoLines.push(
      `**Auteur :** ${authorMention}`,
      `**Date du blacklist :** ${dateStr}`,
      `**Raison du blacklist :** ${reason}`
    );

    const section = new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:search:1579807638407876758> **Informations sur la Blacklist**`),
        new TextDisplayBuilder().setContent(infoLines.join("\n"))
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(target.displayAvatarURL())
      );

    const container = new ContainerBuilder().addSectionComponents(section);

    return message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  },
};