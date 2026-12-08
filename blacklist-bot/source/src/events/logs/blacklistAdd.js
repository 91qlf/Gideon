// src/events/logs/blacklistAdd.js
// Event custom émis manuellement depuis &bl et &blsys (voir
// src/commands/blacklist.js et src/commands/blsys.js). Envoie un message de
// log dans BLACKLIST_LOG_CHANNEL_ID à chaque ajout à la Blacklist, en
// mentionnant les deux rôles définis dans .env (BLACKLIST_LOG_ROLE_1 / _2)
// au-dessus du container.
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { TextDisplayBuilder, MessageFlags } = require("discord.js");
const logger = require("../../utils/logger");
const ui = require("../../utils/ui");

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
    const isSystemType = type === "system";

    const container = ui.panel(
      isSystemType ? "blsys" : "bl",
      "Nouvel ajout",
      isSystemType ? "Blacklist système" : "Blacklist",
      target.displayAvatarURL(),
      ui.field("Utilisateur", `<@${target.id}> · \`${target.id}\``)
    );

    ui.separator(container);
    ui.addText(
      container,
      ui.field("Raison", ui.quote(reason)),
      ui.field("Ajouté par", `<@${author.id}> (${author.username})`),
      ui.field(
        "Banni sur",
        `${bannedCount} serveur(s)` + (failedCount ? ` · échec sur ${failedCount} serveur(s)` : "")
      )
    );
    ui.separator(container);
    ui.addText(container, `-# <t:${Math.floor(Date.now() / 1000)}:F>`);

    // Mentions des rôles au-dessus du container (sinon, rien au-dessus :
    // le titre suffit).
    const components = roleMentions
      ? [new TextDisplayBuilder().setContent(roleMentions), container]
      : [container];

    await channel
      .send({
        components,
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { roles: [role1, role2].filter(Boolean) },
      })
      .catch((err) => {
        logger.error(`Échec de l'envoi du log blacklist : ${err.message}`, "BLACKLIST_LOG");
      });
  },
};
