// src/utils/resolveUser.js
// Résout un utilisateur cible depuis les args d'une commande :
// - soit une mention (@user)
// - soit un ID Discord brut (17 à 20 chiffres)
// Rejette explicitement les bots.
//
// Retour : { user, isBot }
//   - user  : l'utilisateur Discord.js résolu, ou null si rien de valide trouvé
//   - isBot : true si une cible a été trouvée mais qu'il s'agit d'un bot
//             (permet d'afficher un message d'erreur clair côté commande)

const ID_REGEX = /^\d{17,20}$/;

/**
 * @param {import("discord.js").Message} message
 * @param {string[]} args
 * @returns {Promise<{ user: import("discord.js").User | null, isBot: boolean }>}
 */
async function resolveUser(message, args) {
  // 1. Mention directe
  const mentioned = message.mentions.users.first();
  if (mentioned) {
    if (mentioned.bot) return { user: null, isBot: true };
    return { user: mentioned, isBot: false };
  }

  // 2. ID brut dans les arguments (ex: &owner 354994065395154956)
  const rawId = args.find((arg) => ID_REGEX.test(arg));
  if (!rawId) return { user: null, isBot: false };

  try {
    // On tente d'abord le cache, sinon fetch API
    const cached = message.client.users.cache.get(rawId);
    const fetched = cached || (await message.client.users.fetch(rawId));

    if (fetched.bot) return { user: null, isBot: true };
    return { user: fetched, isBot: false };
  } catch {
    // ID invalide / utilisateur inexistant
    return { user: null, isBot: false };
  }
}

module.exports = { resolveUser };