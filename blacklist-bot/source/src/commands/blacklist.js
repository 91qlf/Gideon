// src/commands/blacklist.js
// &bl @user <raison> / &bl <id> <raison>
//   -> ajoute l'utilisateur à la Blacklist avec la raison donnée, ET le
//      bannit de tous les serveurs où le bot est présent et a la permission
//      de bannir
//   -> si déjà blacklist : ne fait rien, redirige vers &unbl
// &bl -> affiche la liste des Blacklist (container paginé, 10 par page)
// &bl search <mot-clé> -> filtre la Blacklist par mot-clé dans la raison
//      (container paginé, 10 par page, affiche la raison de chaque entrée)
// Accès géré via src/utils/permissionsManager.js (défaut : Systems et
// Owners, modifiable via &change bl <niveau>).
// Voir aussi &unbl pour retirer quelqu'un de la Blacklist.
//
// Note : le rate limit de &bl (BL_RATE_LIMIT_MAX / heure) est PARTAGÉ avec
// &blsys (même clé de compteur "bl:<authorId>" dans src/utils/rateLimiter.js) :
// un ajout via &bl ou &blsys consomme le même quota horaire.

const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  PermissionsBitField,
} = require("discord.js");
const { hasCommandAccess } = require("../utils/permissionsManager");
const { getUserLevel, LEVELS } = require("../utils/permissionLevels");
const { isStopBlActive, getStopBlUntil } = require("../utils/stopblManager");
const { isSystem } = require("../utils/systemsManager");
const { check: checkRateLimit, record: recordRateLimit } = require("../utils/rateLimiter");
const {
  getBlacklist,
  addBlacklist,
} = require("../utils/blacklistManager");
const { addHistoryEntry } = require("../utils/blacklistHistoryManager");
const { resolveUser } = require("../utils/resolveUser");
const logger = require("../utils/logger");

const EMOJI_LIST = process.env.EMOJI_LIST || "📜"; // Emoji custom défini dans .env (ex: <:list:123456789012345678>)
const PAGE_SIZE = 10;

// Limite d'ajouts &bl (+ &blsys, compteur partagé) par heure, pour tout le
// monde sauf le System+. Nombre configurable via BL_RATE_LIMIT_MAX dans
// .env (défaut : 5).
const BL_RATE_LIMIT_MAX = parseInt(process.env.BL_RATE_LIMIT_MAX, 10) || 5;
const BL_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 heure, fixe

// Formatte une entrée en détail (façon &blinfo/&info) : utilisateur, type,
// raison, auteur, date. Utilisé en mode "detailed" (&bl search).
function formatDetailedEntry(entry) {
  const dateStr = entry.addedAt
    ? `<t:${Math.floor(entry.addedAt / 1000)}:F>`
    : "Inconnue";
  const type = entry.type === "system" ? "Système" : "Classique";
  const reason = entry.reason || "Aucune raison spécifiée.";
  const authorMention = entry.addedBy
    ? `<@${entry.addedBy}>${entry.addedByUsername ? ` (${entry.addedByUsername})` : ""}`
    : "Inconnu";

  return (
    `**Utilisateur :** <@${entry.id}> (\`${entry.id}\`)\n` +
    `**Type :** ${type}\n` +
    `**Raison :** ${reason}\n` +
    `**Ajouté par :** ${authorMention}\n` +
    `**Date :** ${dateStr}`
  );
}

// options :
//   - title : titre du container (défaut "Liste des Blacklist")
//   - mode : "compact" (défaut, mention + ID) ou "detailed" (infos
//     complètes façon &info/&blinfo : type, raison, auteur, date — utilisé
//     par &bl search)
//   - customIdPrefix : préfixe des customId des boutons (défaut "blacklist"),
//     permet de faire cohabiter plusieurs paginateurs (liste normale vs
//     recherche) sans collision
function buildListContainer(blacklistEntries, page, disableButtons = false, options = {}) {
  const {
    title = "Liste des Blacklist",
    mode = "compact",
    customIdPrefix = "blacklist",
  } = options;

  const totalPages = Math.max(1, Math.ceil(blacklistEntries.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageEntries = blacklistEntries.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const container = new ContainerBuilder();

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`# ${title}`)
  );

  container.addSeparatorComponents(new SeparatorBuilder());

  const detailed = mode === "detailed";

  // Mode compact : même style que &owner / &sys (mention + ID, un par
  // ligne). Mode detailed : bloc complet par entrée façon &info/&blinfo.
  const listContent = pageEntries.length
    ? pageEntries
        .map((entry) =>
          detailed ? formatDetailedEntry(entry) : `<@${entry.id}> - \`${entry.id}\``
        )
        .join(detailed ? "\n\n" : "\n")
    : "*Aucun membre Blacklist pour le moment.*";

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(listContent)
  );

  container.addSeparatorComponents(new SeparatorBuilder());
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `-# Page ${clamped + 1}/${totalPages} - Entrées : ${blacklistEntries.length}`
    )
  );

  if (totalPages > 1) {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`${customIdPrefix}_prev_${clamped}`)
        .setEmoji("⬅️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped === 0),
      new ButtonBuilder()
        .setCustomId(`${customIdPrefix}_next_${clamped}`)
        .setEmoji("➡️")
        .setStyle(ButtonStyle.Primary)
        .setDisabled(disableButtons || clamped >= totalPages - 1)
    );
    container.addActionRowComponents(row);
  }

  return { container, totalPages, clamped };
}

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
// Ex: "&bl @user Spam répété" -> "Spam répété"
function extractReason(args) {
  const cleaned = args.filter(
    (arg) => !/^<@!?\d{17,20}>$/.test(arg) && !/^\d{17,20}$/.test(arg)
  );
  const reason = cleaned.join(" ").trim();
  return reason || "Aucune raison spécifiée.";
}

module.exports = {
  name: "bl",
  aliases: [],

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   * @param {import("discord.js").Client} client
   */
  async execute(message, args, client) {
    const authorId = message.author.id;
    if (!hasCommandAccess("bl", authorId)) return;

    // --- Recherche par mot-clé dans la raison : &bl search <mot-clé> ---
    if (args[0] && args[0].toLowerCase() === "search") {
      const keyword = args.slice(1).join(" ").trim();

      if (!keyword) {
        const container = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            "Utilisation : `&bl search <mot-clé>` pour filtrer la Blacklist par raison."
          )
        );
        return message.channel.send({
          components: [container],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      }

      const lowerKeyword = keyword.toLowerCase();
      const matches = getBlacklist().filter((entry) =>
        (entry.reason || "").toLowerCase().includes(lowerKeyword)
      );

      const searchOptions = {
        title: `<:search:1579807638407876758> Recherche Blacklist : "${keyword}"`,
        mode: "detailed",
        customIdPrefix: "blsearch",
      };

      const { container, totalPages } = buildListContainer(
        matches,
        0,
        false,
        searchOptions
      );

      const sent = await message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });

      if (totalPages <= 1) return;

      const collector = sent.createMessageComponentCollector({ time: 120000 });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== authorId) {
          return interaction.reply({
            content: "Tu ne peux pas utiliser ces boutons.",
            ephemeral: true,
          });
        }

        const [, direction, pageStr] = interaction.customId.split("_");
        const currentPage = parseInt(pageStr, 10);
        const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

        const { container: updatedContainer } = buildListContainer(
          matches,
          newPage,
          false,
          searchOptions
        );

        await interaction.update({
          components: [updatedContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      });

      collector.on("end", async (collected, reason) => {
        if (reason === "messageDelete") return;
        try {
          const lastPage = collected.size
            ? parseInt(collected.last().customId.split("_")[2], 10) +
              (collected.last().customId.split("_")[1] === "next" ? 1 : -1)
            : 0;
          const { container: disabledContainer } = buildListContainer(
            matches,
            lastPage,
            true,
            searchOptions
          );
          await sent.edit({
            components: [disabledContainer],
            flags: MessageFlags.IsComponentsV2,
            allowedMentions: { parse: [] },
          });
        } catch {
          // Message probablement supprimé, on ignore
        }
      });

      return;
    }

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

    // --- Aucune cible valide : affichage de la liste paginée ---
    if (!target) {
      const blacklistIds = getBlacklist();
      const { container, totalPages } = buildListContainer(blacklistIds, 0);

      const sent = await message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });

      if (totalPages <= 1) return;

      const collector = sent.createMessageComponentCollector({
        time: 120000,
      });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== authorId) {
          return interaction.reply({
            content: "Tu ne peux pas utiliser ces boutons.",
            ephemeral: true,
          });
        }

        const [, direction, pageStr] = interaction.customId.split("_");
        const currentPage = parseInt(pageStr, 10);
        const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

        const { container: updatedContainer } = buildListContainer(
          getBlacklist(),
          newPage
        );

        await interaction.update({
          components: [updatedContainer],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      });

      collector.on("end", async (collected, reason) => {
        if (reason === "messageDelete") return;
        try {
          const lastPage = collected.size
            ? parseInt(collected.last().customId.split("_")[2], 10) +
              (collected.last().customId.split("_")[1] === "next" ? 1 : -1)
            : 0;
          const { container: disabledContainer } = buildListContainer(
            getBlacklist(),
            lastPage,
            true
          );
          await sent.edit({
            components: [disabledContainer],
            flags: MessageFlags.IsComponentsV2,
            allowedMentions: { parse: [] },
          });
        } catch {
          // Message probablement supprimé, on ignore
        }
      });

      return;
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

    // --- Une cible valide (mention ou ID) : ajout (+ ban) ou retrait ---
    const blacklistEntries = getBlacklist();
    const alreadyBlacklisted = blacklistEntries.some((e) => e.id === target.id);
    let content;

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
    } else {
      // --- Blocage temporaire &stopbl : réservé aux Systems et System+ ---
      if (isStopBlActive() && getUserLevel(authorId) < LEVELS.system) {
        const until = getStopBlUntil();
        const container = new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `Les ajouts à la Blacklist sont temporairement bloqués. Réactivation <t:${Math.floor(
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
      // System+. Compteur partagé avec &blsys via la même clé. ---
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
        `L'utilisateur a été blacklist pour le motif : ${reason}`
      );

      // Le résultat détaillé des bans reste en log console, le container
      // n'affiche que le message de confirmation demandé.
      logger.info(
        `Blacklist ${target.id} : banni sur ${banned.length} serveur(s)` +
          (failed.length ? `, échec sur ${failed.length} serveur(s) (${failed.join(", ")})` : ""),
        "BLACKLIST"
      );

      // Log dédié (salon + mentions de rôles), voir
      // src/events/logs/blacklistAdd.js
      client.emit("blacklistAdd", {
        target,
        reason,
        author: message.author,
        type: entryData.type || null,
        bannedCount: banned.length,
        failedCount: failed.length,
      });

      content = `<@${target.id}> a été ajouté à la blacklist avec la raison : ${reason}`;
    }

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