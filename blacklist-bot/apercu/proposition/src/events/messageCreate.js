// src/events/messageCreate.js
//
// Mise en forme du message d'erreur : src/utils/ui.js (style commun à tout
// le bot). Le reste est identique.

const logger = require("../utils/logger");
const ui = require("../utils/ui");

module.exports = {
  name: "messageCreate",
  once: false,

  /**
   * @param {import("discord.js").Message} message
   * @param {import("discord.js").Client} client
   */
  async execute(message, client) {
    if (message.author.bot) return;
    if (!message.guild) return;

    const prefix = client.prefix;

    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    if (!commandName) return;

    const command =
      client.commands.get(commandName) ||
      client.commands.get(client.aliases.get(commandName));

    if (!command) return;

    try {
      await command.execute(message, args, client);
    } catch (err) {
      logger.error(`Erreur dans la commande "${commandName}" : ${err.message}`, "COMMAND");
      console.error(err);
      message
        .reply(
          ui.payload(ui.alert("Une erreur est survenue lors de l'exécution de cette commande."), {
            allowedMentions: { parse: [], repliedUser: true },
          })
        )
        .catch(() => {});
    }
  },
};
