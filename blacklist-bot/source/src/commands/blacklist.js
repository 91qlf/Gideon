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
//
// Mise en forme : src/utils/ui.js (style commun à tout le bot).

const { PermissionsBitField } = require("discord.js");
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
const ui = require("../utils/ui");

const ICON = "bl";
const TITLE = "Blacklist";
const PAGE_SIZE = 10;

// Limite d'ajouts &bl (+ &blsys, compteur partagé) par heure, pour tout le
// monde sauf le System+. Nombre configurable via BL_RATE_LIMIT_MAX dans
// .env (défaut : 5).
const BL_RATE_LIMIT_MAX = parseInt(process.env.BL_RATE_LIMIT_MAX, 10) || 5;
const BL_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 heure, fixe

// Une entrée en détail (utilisé par &bl search) : utilisateur, raison en
// citation, puis type, auteur et date en petit.
function formatDetailedEntry(entry) {
  const dateStr = entry.addedAt
    ? `<t:${Math.floor(entry.addedAt / 1000)}:F>`
    : "date inconnue";
  const type = entry.type === "system" ? "Système" : "Classique";
  const reason = entry.reason || "Aucune raison spécifiée.";
  const authorMention = entry.addedBy
    ? `<@${entry.addedBy}>${entry.addedByUsername ? ` (${entry.addedByUsername})` : ""}`
    : "Inconnu";

  return (
    `<@${entry.id}> · \`${entry.id}\`\n` +
    `${ui.quote(reason)}\n` +
    `-# ${type} · ajouté par ${authorMention} · ${dateStr}`
  );
}

// options :
//   - icon / title / subtitle : en-tête du container
//   - mode : "compact" (défaut, mention + ID) ou "detailed" (raison, type,
//     auteur, date — utilisé par &bl search)
//   - customIdPrefix : préfixe des customId des boutons (défaut "blacklist"),
//     permet de faire cohabiter plusieurs paginateurs (liste normale vs
//     recherche) sans collision
//   - emptyText : texte affiché quand il n'y a aucune entrée
function buildListContainer(blacklistEntries, page, disableButtons = false, options = {}) {
  const {
    icon = ICON,
    title = TITLE,
    subtitle = `${ui.plural(blacklistEntries.length, "utilisateur")} dans la blacklist`,
    mode = "compact",
    customIdPrefix = "blacklist",
    emptyText = "Aucun membre dans la blacklist pour le moment.",
  } = options;

  const totalPages = Math.max(1, Math.ceil(blacklistEntries.length / PAGE_SIZE));
  const clamped = Math.min(Math.max(page, 0), totalPages - 1);
  const pageEntries = blacklistEntries.slice(
    clamped * PAGE_SIZE,
    clamped * PAGE_SIZE + PAGE_SIZE
  );

  const detailed = mode === "detailed";
  const container = ui.panel(icon, title, subtitle);
  ui.separator(container);

  ui.addText(
    container,
    pageEntries.length
      ? pageEntries
          .map((entry) =>
            detailed ? formatDetailedEntry(entry) : `<@${entry.id}> · \`${entry.id}\``
          )
          .join(detailed ? "\n\n" : "\n")
      : ui.quote(emptyText)
  );

  ui.separator(container);
  ui.addText(
    container,
    `-# Page ${clamped + 1}/${totalPages} · ${ui.plural(blacklistEntries.length, "entrée")}`
  );

  if (totalPages > 1) {
    container.addActionRowComponents(
      ui.pager(customIdPrefix, clamped, totalPages, disableButtons)
    );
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
        return ui.send(
          message,
          ui.notice(
            ICON,
            TITLE,
            "Utilisation : `&bl search <mot-clé>` pour filtrer la Blacklist par raison."
          )
        );
      }

      const lowerKeyword = keyword.toLowerCase();
      const matches = getBlacklist().filter((entry) =>
        (entry.reason || "").toLowerCase().includes(lowerKeyword)
      );

      const searchOptions = {
        icon: "ui_search",
        title: `Recherche : « ${keyword} »`,
        subtitle: `Blacklist · ${ui.plural(matches.length, "résultat")}`,
        mode: "detailed",
        customIdPrefix: "blsearch",
        emptyText: "Aucune entrée de la blacklist ne correspond à cette recherche.",
      };

      const { container, totalPages } = buildListContainer(
        matches,
        0,
        false,
        searchOptions
      );

      const sent = await ui.send(message, container);

      if (totalPages <= 1) return;

      const collector = sent.createMessageComponentCollector({ time: 120000 });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== authorId) {
          return ui.notYours(interaction);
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
            matches,
            lastPage,
            true,
            searchOptions
          );
          await sent.edit(ui.payload(disabledContainer));
        } catch {
          // Message probablement supprimé, on ignore
        }
      });

      return;
    }

    const { user: target, isBot } = await resolveUser(message, args);

    // --- La cible trouvée est un bot : refus explicite ---
    if (isBot) {
      return ui.send(
        message,
        ui.failure(ICON, TITLE, "Les bots ne peuvent pas être ajoutés à la liste des Blacklist.")
      );
    }

    // --- Aucune cible valide : affichage de la liste paginée ---
    if (!target) {
      const blacklistIds = getBlacklist();
      const { container, totalPages } = buildListContainer(blacklistIds, 0);

      const sent = await ui.send(message, container);

      if (totalPages <= 1) return;

      const collector = sent.createMessageComponentCollector({
        time: 120000,
      });

      collector.on("collect", async (interaction) => {
        if (interaction.user.id !== authorId) {
          return ui.notYours(interaction);
        }

        const [, direction, pageStr] = interaction.customId.split("_");
        const currentPage = parseInt(pageStr, 10);
        const newPage = direction === "next" ? currentPage + 1 : currentPage - 1;

        const { container: updatedContainer } = buildListContainer(
          getBlacklist(),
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
            getBlacklist(),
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

    // --- Impossible de se blacklist soi-même (classique ou système) ---
    if (target.id === authorId) {
      return ui.send(
        message,
        ui.failure(ICON, TITLE, "Tu ne peux pas t'ajouter toi-même à la Blacklist.")
      );
    }

    // --- Un System+ (OWNER_ID) ne peut jamais être blacklist, même par un
    // autre System+ (cas possible depuis que OWNER_ID accepte plusieurs ID). ---
    if (isSystem(target.id)) {
      return ui.send(
        message,
        ui.failure(ICON, TITLE, `<@${target.id}> est System+ et ne peut pas être blacklist.`)
      );
    }

    // --- Protection du staff : un Owner ou un System (au sens de
    // systems.json / &sys) ne peut pas blacklist un membre Whitelist, Owner
    // ou System. Seul le System+ (OWNER_ID) peut blacklist n'importe qui,
    // quel que soit son niveau, et ce peu importe &bl ou &blsys. ---
    if (!isSystem(authorId) && getUserLevel(target.id) >= LEVELS.whitelist) {
      return ui.send(
        message,
        ui.failure(
          ICON,
          TITLE,
          `<@${target.id}> fait partie du staff (Whitelist, Owner ou System) et ne peut pas être blacklist. Seul le System+ peut le faire.`
        )
      );
    }

    // --- Une cible valide (mention ou ID) : ajout (+ ban) ---
    const blacklistEntries = getBlacklist();
    const alreadyBlacklisted = blacklistEntries.some((e) => e.id === target.id);

    if (alreadyBlacklisted) {
      return ui.send(
        message,
        ui.failure(
          ICON,
          TITLE,
          `<@${target.id}> est déjà dans la liste des Blacklist. Utilise \`&unbl\` pour le retirer.`
        )
      );
    }

    // --- Blocage temporaire &stopbl : réservé aux Systems et System+ ---
    if (isStopBlActive() && getUserLevel(authorId) < LEVELS.system) {
      const until = getStopBlUntil();
      return ui.send(
        message,
        ui.failure(
          ICON,
          TITLE,
          `Les ajouts à la Blacklist sont temporairement bloqués. Réactivation <t:${Math.floor(
            until / 1000
          )}:R>.`
        )
      );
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
        return ui.send(
          message,
          ui.failure(
            ICON,
            TITLE,
            `Tu as atteint la limite de ${BL_RATE_LIMIT_MAX} ajouts à la Blacklist par heure (&bl + &blsys cumulés). Réessaie <t:${Math.floor(
              resetAt / 1000
            )}:R>.`
          )
        );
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
    // n'affiche que le message de confirmation.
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

    return ui.send(
      message,
      ui.notice(
        ICON,
        TITLE,
        `<@${target.id}> a été ajouté à la blacklist.`,
        ui.field("Raison", ui.quote(reason))
      )
    );
  },
};
