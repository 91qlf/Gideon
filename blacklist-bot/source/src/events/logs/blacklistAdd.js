// src/events/logs/blacklistAdd.js
// Event custom émis manuellement depuis &bl et &blsys (voir
// src/commands/blacklist.js et src/commands/blsys.js). Envoie un message de
// log dans BLACKLIST_LOG_CHANNEL_ID à chaque ajout à la Blacklist, en
// mentionnant les deux rôles définis dans .env (BLACKLIST_LOG_ROLE_1 / _2)
// au-dessus du container.

const {
  ContainerBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MessageFlags,
} = require("discord.js");
const logger = require("../../utils/logger");

module.exports = {
  name: "blacklistAdd",
  once: false,

  /**
   * @param {{ target: import("discord.js").User, reason: string, author: import("discord.js").User, type: string|null, bannedCount: number, failedCount: number }} data
   * @param {import("discord.js").Client} client
   */
  async execute(data, client) {
    const channelId = process.env.BLACKLIST_LOG_CHANNEL_ID;
    if (!channelId) return;

    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel || !channel.isTextBased()) {
      logger.warn(
        "BLACKLIST_LOG_CHANNEL_ID invalide ou salon introuvable, log de blacklist ignoré.",
        "BLACKLIST_LOG"
      );
      return;
    }

    const role1 = process.env.BLACKLIST_LOG_ROLE_1;
    const role2 = process.env.BLACKLIST_LOG_ROLE_2;
    const roleMentions = [role1, role2].filter(Boolean).map((r) => `<@&${r}>`).join(" ");

    const { target, reason, author, type, bannedCount, failedCount } = data;

    const container = new ContainerBuilder();

    // Mentions "au-dessus" : première ligne du container, avant tout le reste.
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        roleMentions || "**Nouvel ajout à la Blacklist**"
      )
    );

    container.addSeparatorComponents(new SeparatorBuilder());

    const infoLines = [
      `**Utilisateur :** <@${target.id}> (\`${target.id}\`)`,
      `**Type :** ${type === "system" ? "Système" : "Classique"}`,
      `**Raison :** ${reason}`,
      `**Ajouté par :** <@${author.id}> (${author.username})`,
      `**Banni sur :** ${bannedCount} serveur(s)` +
        (failedCount ? ` - échec sur ${failedCount} serveur(s)` : ""),
    ];

    const section = new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent("# Nouvel ajout - Blacklist"),
        new TextDisplayBuilder().setContent(infoLines.join("\n"))
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(target.displayAvatarURL())
      );

    container.addSectionComponents(section);
    container.addSeparatorComponents(new SeparatorBuilder());
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${Math.floor(Date.now() / 1000)}:F>`)
    );

    await channel
      .send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { roles: [role1, role2].filter(Boolean) },
      })
      .catch((err) => {
        logger.error(`Échec de l'envoi du log blacklist : ${err.message}`, "BLACKLIST_LOG");
      });
  },
};