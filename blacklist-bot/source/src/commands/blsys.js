// src/commands/blsys.js
// &blsys @user <raison> / &blsys <id> <raison>
//   -> ajoute l'utilisateur à la Blacklist avec le type "Système", ET le
//      bannit de tous les serveurs où le bot est présent et a la permission
//      de bannir (même comportement que &bl)
//   -> si déjà blacklist : ne fait rien, redirige vers &unbl
//
// Différences avec &bl :
//   - Accès géré via src/utils/permissionsManager.js (défaut : Systems et
//     System+, modifiable via &change blsys <niveau>)
//   - L'entrée créée est marquée type: "system" :
//       - &unbl n'autorise que l'auteur du &blsys à la retirer (voir unbl.js)
//       - &blinfo affiche une ligne "Type : Blacklist système" en plus
//
// Rate limit : PARTAGÉ avec &bl (même clé de compteur "bl:<authorId>" dans
// src/utils/rateLimiter.js, même quota BL_RATE_LIMIT_MAX / heure). Un ajout
// via &bl ou &blsys consomme le même quota horaire ; le System+ (OWNER_ID)
// n'est jamais limité.

const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags,
  PermissionsBitField,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getUserLevel, LEVELS } = require("../utils/permissionLevels");
const { isStopBlActive, getStopBlUntil } = require("../utils/stopblManager");
const { isSystem } = require("../utils/systemsManager");
const { check: checkRateLimit, record: recordRateLimit } = require("../utils/rateLimiter");
const { getBlacklist, addBlacklist } = require("../utils/blacklistManager");
const { addHistoryEntry } = require("../utils/blacklistHistoryManager");
const { resolveUser } = require("../utils/resolveUser");
const logger = require("../utils/logger");

// Même quota que &bl (voir src/commands/blacklist.js) : compteur partagé.
const BL_RATE_LIMIT_MAX = parseInt(process.env.BL_RATE_LIMIT_MAX, 10) || 5;
const BL_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 heure, fixe

// Bannit userId de tous les serveurs où le bot est présent et a la
// permission BanMembers. Ignore silencieusement les serveurs sans la perm.
// Retourne { banned: string[], failed: string[] } (noms de serveurs).
async function banEverywhere(client, userId, reason) {
  const banned = [];
  const failed = [];

  for (const guild of client.guilds.cache.values()) {
    try {
      const me = guild.members.me ?? (await guild.members.fetchMe());
      if (!me.permissions.has(PermissionsBitField.Flags.BanMembers)) {
        continue; // Pas la perm sur ce serveur : on ignore silencieusement
      }

      const existingBan = await guild.bans.fetch(userId).catch(() => null);
      if (existingBan) continue; // Déjà banni ici, rien à faire

      await guild.members.ban(userId, { reason });
      banned.push(guild.name);
    } catch (err) {
      failed.push(guild.name);
      logger.warn(
        `Impossible de bannir ${userId} sur "${guild.name}" : ${err.message}`,
        "BLACKLIST"
      );
    }
  }

  return { banned, failed };
}

// Extrait la raison depuis les args restants une fois la mention/l'ID retiré.
function extractReason(args) {
  const cleaned = args.filter(
    (arg) => !/^<@!?\d{17,20}>$/.test(arg) && !/^\d{17,20}$/.test(arg)
  );
  const reason = cleaned.join(" ").trim();
  return reason || "Aucune raison spécifiée.";
}

module.exports = {
  name: "blsys",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   * @param {import("discord.js").Client} client
   */
  async execute(message, args, client) {
    const authorId = message.author.id;

    if (!hasCommandAccess("blsys", authorId)) return;

    const { user: target, isBot } = await resolveUser(message, args);

    // --- La cible trouvée est un bot : refus explicite ---
    if (isBot) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "Les bots ne peuvent pas être ajoutés à la liste des Blacklist."
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // --- Aucune cible valide : rappel d'utilisation (la liste complète
    // reste consultable via &bl, qui inclut aussi les blacklists système) ---
    if (!target) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "Utilisation : `&blsys @utilisateur <raison>` ou `&blsys <id> <raison>`."
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // --- Impossible de se blacklist soi-même (classique ou système) ---
    if (target.id === authorId) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "Tu ne peux pas t'ajouter toi-même à la Blacklist."
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // --- Un System+ (OWNER_ID) ne peut jamais être blacklist, même par un
    // autre System+ (cas possible depuis que OWNER_ID accepte plusieurs ID). ---
    if (isSystem(target.id)) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `<@${target.id}> est System+ et ne peut pas être blacklist.`
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // --- Protection du staff : un Owner ou un System (au sens de
    // systems.json / &sys) ne peut pas blacklist un membre Whitelist, Owner
    // ou System. Seul le System+ (OWNER_ID) peut blacklist n'importe qui,
    // quel que soit son niveau, et ce peu importe &bl ou &blsys. ---
    if (!isSystem(authorId) && getUserLevel(target.id) >= LEVELS.whitelist) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `<@${target.id}> fait partie du staff (Whitelist, Owner ou System) et ne peut pas être blacklist. Seul le System+ peut le faire.`
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // --- Une cible valide : ajout (+ ban) avec le type "système" ---
    const blacklistEntries = getBlacklist();
    const alreadyBlacklisted = blacklistEntries.some((e) => e.id === target.id);

    if (alreadyBlacklisted) {
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `<@${target.id}> est déjà dans la liste des Blacklist. Utilise \`&unbl\` pour le retirer.`
        )
      );
      return message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    // --- Blocage temporaire &stopbl : réservé aux Systems et System+ ---
    if (isStopBlActive() && getUserLevel(authorId) < LEVELS.system) {
      const until = getStopBlUntil();
      const container = new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `Les ajouts à la Blacklist sont temporairement bloqués (réservé aux Systems et System+). Réactivation <t:${Math.floor(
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

    // --- Limite de débit : X &bl (+ &blsys) par heure, sauf pour le
    // System+. Compteur PARTAGÉ avec &bl (même clé "bl:<authorId>") : si
    // le quota a déjà été partiellement consommé via &bl, il reste d'autant
    // moins de marge ici, et inversement. ---
    if (!isSystem(authorId)) {
      const { allowed, resetAt } = checkRateLimit(
        `bl:${authorId}`,
        BL_RATE_LIMIT_MAX,
        BL_RATE_LIMIT_WINDOW_MS
      );
      if (!allowed) {
        const container = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `Tu as atteint la limite de ${BL_RATE_LIMIT_MAX} ajouts à la Blacklist par heure (&bl + &blsys cumulés). Réessaie <t:${Math.floor(
              resetAt / 1000
            )}:R>.`
          )
        );
        return message.channel.send({
          components: [container],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      }
    }

    const reason = extractReason(args);
    const entryData = {
      reason,
      addedBy: message.author.id,
      addedByUsername: message.author.username,
      addedByDisplayName: message.author.globalName || message.author.username,
      addedAt: Date.now(),
      type: "system",
    };
    addBlacklist(target.id, entryData);
    addHistoryEntry(target.id, entryData);

    // Comptabilisé seulement après un ajout réussi (pas d'incrémentation
    // sur les tentatives bloquées par &stopbl ou "déjà blacklist").
    if (!isSystem(authorId)) {
      recordRateLimit(`bl:${authorId}`, BL_RATE_LIMIT_WINDOW_MS);
    }

    const { banned, failed } = await banEverywhere(
      client,
      target.id,
      `L'utilisateur a été blacklist (système) pour le motif : ${reason}`
    );

    // Le résultat détaillé des bans reste en log console, le container
    // n'affiche que le message de confirmation demandé.
    logger.info(
      `Blacklist système ${target.id} : banni sur ${banned.length} serveur(s)` +
        (failed.length ? `, échec sur ${failed.length} serveur(s) (${failed.join(", ")})` : ""),
      "BLACKLIST"
    );

    // Log dédié (salon + mentions de rôles), voir
    // src/events/logs/blacklistAdd.js
    client.emit("blacklistAdd", {
      target,
      reason,
      author: message.author,
      type: "system",
      bannedCount: banned.length,
      failedCount: failed.length,
    });

    const content = `<@${target.id}> a été ajouté à la blacklist avec la raison : ${reason}`;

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