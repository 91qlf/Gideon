// src/commands/unbl.js
// &unbl @user / &unbl <id>
//   -> retire l'utilisateur de la Blacklist
//   -> le débannit de tous les serveurs où le bot est présent, où il a la
//      permission de bannir/débannir, et où il est effectivement banni
// Accès géré via src/utils/permissionsManager.js (défaut : Systems et
// Owners, modifiable via &change unbl <niveau>).
//
// &stopbl bloque aussi &unbl (comme &bl et &blsys), toujours réservé aux
// Systems et System+ en cas de blocage actif (voir src/utils/stopblManager.js).

const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags,
  PermissionsBitField,
} = require("discord.js");
const { isSystem } = require("../utils/systemsManager");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getUserLevel, LEVELS } = require("../utils/permissionLevels");
const { isStopBlActive, getStopBlUntil } = require("../utils/stopblManager");
const {
  isBlacklisted,
  removeBlacklist,
  getBlacklistEntry,
} = require("../utils/blacklistManager");
const { closeHistoryEntry } = require("../utils/blacklistHistoryManager");
const { resolveUser } = require("../utils/resolveUser");
const logger = require("../utils/logger");

// Débannit userId de tous les serveurs où le bot est présent, a la
// permission BanMembers, et où l'utilisateur est effectivement banni.
// Retourne { unbanned: string[], failed: string[] } (noms de serveurs).
async function unbanEverywhere(client, userId, reason) {
  const unbanned = [];
  const failed = [];

  for (const guild of client.guilds.cache.values()) {
    try {
      const me = guild.members.me ?? (await guild.members.fetchMe());
      if (!me.permissions.has(PermissionsBitField.Flags.BanMembers)) {
        continue; // Pas la perm sur ce serveur : on ignore silencieusement
      }

      const existingBan = await guild.bans.fetch(userId).catch(() => null);
      if (!existingBan) continue; // Pas banni ici, rien à faire

      await guild.members.unban(userId, reason);
      unbanned.push(guild.name);
    } catch (err) {
      failed.push(guild.name);
      logger.warn(
        `Impossible de débannir ${userId} sur "${guild.name}" : ${err.message}`,
        "BLACKLIST"
      );
    }
  }

  return { unbanned, failed };
}

module.exports = {
  name: "unbl",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   * @param {import("discord.js").Client} client
   */
  async execute(message, args, client) {
    const authorId = message.author.id;
    if (!hasCommandAccess("unbl", authorId)) return;

    const { user: target } = await resolveUser(message, args);
    if (!target) return;

    if (!isBlacklisted(target.id)) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `<@${target.id}> n'est pas dans la liste des Blacklist.`
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // --- Blocage temporaire &stopbl : réservé aux Systems et System+,
    // s'applique aussi aux retraits (&unbl), pas seulement aux ajouts. ---
    if (isStopBlActive() && getUserLevel(authorId) < LEVELS.system) {
      const until = getStopBlUntil();
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `Les ajouts et retraits de la Blacklist sont temporairement bloqués. Réactivation <t:${Math.floor(
            until / 1000
          )}:R>.`
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // Blacklist de type "système" (&blsys) : seul son auteur peut la
    // retirer, sauf le System+ (isSystem) qui peut toujours passer outre.
    const entry = getBlacklistEntry(target.id);
    if (entry?.type === "system" && entry.addedBy !== authorId && !isSystem(authorId)) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `<@${target.id}> est en blacklist Système. Seul <@${entry.addedBy}> (ou le System+) peut le retirer de la Blacklist.`
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    removeBlacklist(target.id);
    closeHistoryEntry(target.id, {
      removedAt: Date.now(),
      removedBy: message.author.id,
      removedByUsername: message.author.username,
    });

    const { unbanned, failed } = await unbanEverywhere(
      client,
      target.id,
      `L'utilisateur a été deblacklist par : ${message.author.tag}`
    );

    // Le détail des débannissements reste en log console, le container
    // n'affiche que le message de confirmation demandé.
    logger.info(
      `Unblacklist ${target.id} : débanni sur ${unbanned.length} serveur(s)` +
        (failed.length ? `, échec sur ${failed.length} serveur(s) (${failed.join(", ")})` : ""),
      "BLACKLIST"
    );

    const container = new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `<@${target.id}> a été retiré de la blacklist.`
      )
    );

    return message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  },
};