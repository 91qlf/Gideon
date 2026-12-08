// src/events/guildMemberAdd.js
// Si un membre qui rejoint un serveur est toujours dans la Blacklist
// (débanni manuellement mais pas déblacklist), le bot le rebannit
// immédiatement, et ce jusqu'à ce qu'il soit retiré de la Blacklist.
//
// Nécessite l'intent GatewayIntentBits.GuildMembers (déjà activé dans
// index.js) et la permission "Bannir des membres" pour le bot sur le
// serveur concerné.

const { PermissionsBitField } = require("discord.js");
const { isBlacklisted, getBlacklistReason } = require("../utils/blacklistManager");
const logger = require("../utils/logger");

module.exports = {
  name: "guildMemberAdd",
  once: false,

  /**
   * @param {import("discord.js").GuildMember} member
   */
  async execute(member) {
    if (!isBlacklisted(member.id)) return;

    const guild = member.guild;

    const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null));
    if (!me) return;

    if (!me.permissions.has(PermissionsBitField.Flags.BanMembers)) {
      logger.warn(
        `${member.user.tag} (blacklist) a rejoint "${guild.name}" mais le bot n'a pas la permission de bannir.`,
        "BLACKLIST"
      );
      return;
    }

    try {
      const reason = getBlacklistReason(member.id) || "Aucune raison spécifiée.";
      await member.ban({
        reason: `L'utilisateur a été blacklist pour le motif : ${reason}`,
      });
      logger.event(
        `${member.user.tag} (blacklist) a été rebanni automatiquement sur "${guild.name}".`,
        "BLACKLIST"
      );
    } catch (err) {
      logger.error(
        `Échec du rebannissement automatique de ${member.user.tag} sur "${guild.name}" : ${err.message}`,
        "BLACKLIST"
      );
    }
  },
};