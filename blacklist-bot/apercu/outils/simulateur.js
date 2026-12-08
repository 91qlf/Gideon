// blacklist-bot/apercu/outils/simulateur.js
// Fait tourner le VRAI code du bot (handlers, commandes, events) avec un
// faux Discord en mémoire, pour capturer exactement ce que chaque commande
// envoie, sans token ni connexion.
//
// Pour chaque scénario, on récupère :
//   - frames  : ce qui s'affiche dans le salon après chaque étape
//               (message tapé, clic sur un bouton, fin du délai…) ;
//   - effects : tout ce que le bot FAIT (fichiers de données écrits,
//               bans/débans, events émis, collectors, boutons/ids, pings,
//               logs console). C'est ce qu'on compare entre le bot
//               d'origine et la version restylée : ça doit être identique.

"use strict";

const fs = require("fs");
const path = require("path");
const { Collection } = require("discord.js");

// ------------------------------------------------------------------
// Horloge figée : Date.now() et new Date() renvoient clock.now
// ------------------------------------------------------------------

const RealDate = Date;
const clock = { now: RealDate.now() };

class FakeDate extends RealDate {
  constructor(...args) {
    if (args.length === 0) super(clock.now);
    else super(...args);
  }
  static now() {
    return clock.now;
  }
}

function installClock() {
  global.Date = FakeDate;
}

// ------------------------------------------------------------------
// Outils sur les payloads
// ------------------------------------------------------------------

const ANSI = /\x1b\[[0-9;]*m/g;
const EPHEMERAL = 64;

function toJSON(c) {
  return c && typeof c.toJSON === "function" ? c.toJSON() : c;
}

function clone(v) {
  return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
}

function normalizePayload(p) {
  if (p == null) p = {};
  if (typeof p === "string") p = { content: p };
  let flags = p.flags ?? 0;
  if (typeof flags !== "number") flags = Number(flags?.bitfield ?? flags) || 0;
  const out = { flags, ephemeral: Boolean(p.ephemeral) || (flags & EPHEMERAL) === EPHEMERAL };
  if ("content" in p) out.content = p.content ?? null;
  // toJSON() des builders discord.js valide aussi chaque composant.
  if ("components" in p) out.components = clone((p.components || []).map(toJSON));
  if ("embeds" in p) out.embeds = clone((p.embeds || []).map(toJSON));
  out.allowedMentions = p.allowedMentions === undefined ? undefined : clone(p.allowedMentions);
  return out;
}

function walkComponents(list, fn) {
  const visit = (c) => {
    if (!c || typeof c !== "object") return;
    fn(c);
    if (Array.isArray(c.components)) c.components.forEach(visit);
    if (c.accessory) visit(c.accessory);
  };
  (list || []).forEach(visit);
}

// Boutons / menus : type, custom_id, désactivé (le style et le texte sont
// de l'apparence, pas du fonctionnement).
function interactiveSummary(components) {
  const out = [];
  walkComponents(components, (c) => {
    if (c.type === 2) out.push(`button ${c.custom_id ?? c.url} ${c.disabled ? "désactivé" : "actif"}`);
    if (c.type === 3) {
      const values = (c.options || []).map((o) => o.value).join(",");
      out.push(`select ${c.custom_id} [${values}] ${c.disabled ? "désactivé" : "actif"}`);
    }
  });
  return out;
}

function allText(payload) {
  const parts = [];
  if (payload.content) parts.push(payload.content);
  walkComponents(payload.components, (c) => {
    if (c.type === 10) parts.push(c.content);
  });
  for (const e of payload.embeds || []) {
    parts.push(e.title || "", e.description || "");
    for (const f of e.fields || []) parts.push(f.name, f.value);
  }
  return parts.join("\n");
}

// Qui est réellement notifié (ping) par ce message, d'après les mentions
// présentes dans le texte et allowedMentions.
function computePings(payload, replyTo) {
  const text = allText(payload);
  const users = [...new Set([...text.matchAll(/<@!?(\d{17,20})>/g)].map((m) => m[1]))];
  const roles = [...new Set([...text.matchAll(/<@&(\d{17,20})>/g)].map((m) => m[1]))];
  const am = payload.allowedMentions;
  const parse = am?.parse ?? (am ? [] : ["users", "roles", "everyone"]);
  const pinged = [];
  for (const id of users) {
    if (parse.includes("users") || (am?.users || []).includes(id)) pinged.push(`user:${id}`);
  }
  for (const id of roles) {
    if (parse.includes("roles") || (am?.roles || []).includes(id)) pinged.push(`role:${id}`);
  }
  if (replyTo && am?.repliedUser !== false) pinged.push(`reply:${replyTo.author.id}`);
  return pinged.sort();
}

// Limites Discord des messages Components V2.
function checkLimits(payload, warnings, where) {
  let count = 0;
  let textLength = 0;
  walkComponents(payload.components, (c) => {
    count++;
    if (c.type === 10) textLength += c.content.length;
  });
  if (count > 40) warnings.push(`${where} : ${count} composants (max 40)`);
  if (textLength > 4000) warnings.push(`${where} : ${textLength} caractères de texte (max 4000)`);
  return { count, textLength };
}

// ------------------------------------------------------------------
// Faux objets Discord
// ------------------------------------------------------------------

function makeUser(u) {
  const avatar = `https://cdn.discordapp.com/avatars/${u.id}/avatar.png`;
  return {
    id: u.id,
    username: u.username,
    globalName: u.globalName ?? null,
    displayName: u.globalName ?? u.username,
    bot: Boolean(u.bot),
    system: false,
    discriminator: "0",
    tag: u.username,
    avatar: "avatar",
    displayAvatarURL: () => avatar,
    avatarURL: () => avatar,
    toString: () => `<@${u.id}>`,
  };
}

class FakeCollector {
  constructor(ctx, message, options) {
    this.ctx = ctx;
    this.message = message;
    this.options = options || {};
    this.collected = new Collection();
    this.listeners = { collect: [], end: [] };
    this.ended = false;
  }

  on(event, fn) {
    (this.listeners[event] ||= []).push(fn);
    return this;
  }

  once(event, fn) {
    return this.on(event, fn);
  }

  async handle(interaction) {
    if (this.ended) return false;
    const { componentType, filter, max } = this.options;
    if (componentType && componentType !== interaction.componentType) return false;
    if (filter && !(await filter(interaction, this.collected))) return false;
    this.collected.set(interaction.id, interaction);
    for (const fn of this.listeners.collect) await this.ctx.guard(() => fn(interaction));
    if (max && this.collected.size >= max) await this.stop("limit");
    return true;
  }

  async stop(reason = "user") {
    if (this.ended) return;
    this.ended = true;
    for (const fn of this.listeners.end) await this.ctx.guard(() => fn(this.collected, reason));
  }
}

class FakeMessage {
  constructor(ctx, channel, author, payload) {
    this.ctx = ctx;
    this.id = ctx.nextId();
    this.channel = channel;
    this.channelId = channel.id;
    this.guild = channel.guild;
    this.client = ctx.client;
    this.author = author;
    this.payload = payload;
    this.edited = false;
    this.createdTimestamp = clock.now;
  }

  applyPayload(p) {
    const next = normalizePayload(p);
    for (const key of ["content", "components", "embeds"]) {
      if (key in next) this.payload[key] = next[key];
    }
    this.payload.flags |= next.flags;
    if (next.allowedMentions !== undefined) this.payload.allowedMentions = next.allowedMentions;
    this.edited = true;
    this.ctx.touch(this);
    return next;
  }

  async edit(p) {
    const next = this.applyPayload(p);
    this.ctx.record("edit", this, next);
    return this;
  }

  createMessageComponentCollector(options = {}) {
    const collector = new FakeCollector(this.ctx, this, options);
    this.ctx.collectors.push(collector);
    this.ctx.effects.collectors.push({
      step: this.ctx.stepIndex,
      time: options.time ?? null,
      max: options.max ?? null,
      componentType: options.componentType ?? null,
      filter: Boolean(options.filter),
    });
    return collector;
  }

  async delete() {
    this.deleted = true;
    this.ctx.record("delete", this, null);
  }
}

// ------------------------------------------------------------------
// Contexte d'un scénario
// ------------------------------------------------------------------

function createContext({ fixture, botDir }) {
  const ctx = {
    botDir,
    fixture,
    seq: 0,
    stepIndex: 0,
    pending: [],
    collectors: [],
    messages: [],
    touched: [],
    failNextSend: null,
    effects: { ops: [], calls: [], events: [], collectors: [], logs: [], errors: [], warnings: [] },
  };

  ctx.nextId = () => String(500000000000000000n + BigInt(++ctx.seq));

  ctx.users = new Map();
  for (const u of fixture.users) ctx.users.set(u.id, makeUser(u));
  ctx.botUser = makeUser(fixture.bot);
  ctx.users.set(ctx.botUser.id, ctx.botUser);
  ctx.user = (key) => {
    const u = fixture.users.find((x) => x.key === key);
    if (!u) throw new Error(`Utilisateur de test inconnu : ${key}`);
    return ctx.users.get(u.id);
  };

  ctx.touch = (m) => {
    if (!ctx.touched.includes(m)) ctx.touched.push(m);
  };

  // Exécute fn et note une éventuelle exception (sans arrêter le scénario).
  ctx.guard = async (fn) => {
    try {
      await fn();
    } catch (err) {
      ctx.effects.errors.push(String(err && err.message ? err.message : err));
    }
  };

  ctx.record = (op, message, payload) => {
    const entry = { step: ctx.stepIndex, op, channel: message.channel.name };
    if (payload) {
      entry.ephemeral = payload.ephemeral;
      if (payload.components) entry.interactive = interactiveSummary(payload.components);
      entry.pings = computePings(payload, message.replyTo ? message.replyToMessage : null);
      checkLimits(
        { components: payload.components || message.payload.components },
        ctx.effects.warnings,
        `étape ${ctx.stepIndex} (${op})`
      );
    }
    ctx.effects.ops.push(entry);
  };

  // --- Guildes (serveurs) : bans en mémoire. banFails : le ban échoue
  // sur ce serveur avec ce message d'erreur. ---
  const guilds = new Collection();
  for (const g of fixture.guilds) {
    const bans = new Set(g.bans || []);
    const me = { permissions: { has: () => g.canBan } };
    guilds.set(g.id, {
      id: g.id,
      name: g.name,
      members: {
        me,
        fetchMe: async () => me,
        ban: async (userId, options) => {
          if (g.banFails) {
            ctx.effects.calls.push(`ban ${userId} sur « ${g.name} » : échec (${g.banFails})`);
            throw new Error(g.banFails);
          }
          ctx.effects.calls.push(`ban ${userId} sur « ${g.name} » : ${options?.reason ?? ""}`);
          bans.add(userId);
        },
        unban: async (userId, reason) => {
          ctx.effects.calls.push(`unban ${userId} sur « ${g.name} » : ${reason ?? ""}`);
          bans.delete(userId);
        },
      },
      bans: {
        fetch: async (userId) => {
          if (bans.has(userId)) return { user: ctx.users.get(userId) ?? { id: userId }, reason: null };
          throw new Error("Unknown Ban");
        },
        remove: async (userId, reason) => {
          ctx.effects.calls.push(`unban ${userId} sur « ${g.name} » : ${reason ?? ""}`);
          bans.delete(userId);
        },
      },
    });
  }
  const mainGuild = guilds.first();

  // --- Salons ---
  ctx.channels = new Map();
  for (const c of fixture.channels) {
    const channel = {
      id: c.id,
      name: c.name,
      guild: mainGuild,
      isTextBased: () => true,
      send: async (payload) => ctx.post(channel, payload, { op: "send" }),
    };
    ctx.channels.set(c.id, channel);
  }
  ctx.mainChannel = ctx.channels.get(fixture.channels[0].id);

  // Message envoyé par le bot (send, reply, réponse à une interaction).
  ctx.post = async (channel, payload, { op, replyTo, ephemeralTo } = {}) => {
    if (op === "send" && ctx.failNextSend) {
      const err = ctx.failNextSend;
      ctx.failNextSend = null;
      throw err;
    }
    const normalized = normalizePayload(payload);
    normalized.components ||= [];
    const message = new FakeMessage(ctx, channel, ctx.botUser, normalized);
    if (replyTo) {
      message.replyTo = { name: replyTo.author.displayName, content: replyTo.content };
      message.replyToMessage = replyTo;
    }
    if (ephemeralTo && normalized.ephemeral) message.visibleTo = ephemeralTo.displayName;
    ctx.messages.push(message);
    ctx.touch(message);
    ctx.record(op, message, normalized);
    return message;
  };

  // --- Client ---
  const listeners = new Map();
  const client = {
    prefix: fixture.prefix,
    commands: new Collection(),
    aliases: new Collection(),
    user: ctx.botUser,
    guilds: { cache: guilds },
    users: {
      cache: new Collection([...ctx.users.entries()]),
      fetch: async (id) => {
        const u = ctx.users.get(String(id));
        if (!u) throw new Error("Unknown User");
        return u;
      },
    },
    channels: {
      fetch: async (id) => ctx.channels.get(String(id)) ?? null,
      cache: new Collection([...ctx.channels.entries()]),
    },
    application: {
      emojis: {
        fetch: async () => new Collection(),
        create: async ({ attachment, name }) => {
          if (!fs.existsSync(attachment)) throw new Error(`Fichier introuvable : ${attachment}`);
          ctx.emojiFiles = (ctx.emojiFiles || 0) + 1;
          return { id: fixture.emojiId(name), name, animated: false };
        },
      },
    },
    on(name, fn) {
      (listeners.get(name) || listeners.set(name, []).get(name)).push({ fn, once: false });
      return client;
    },
    once(name, fn) {
      (listeners.get(name) || listeners.set(name, []).get(name)).push({ fn, once: true });
      return client;
    },
    emit(name, ...args) {
      const list = listeners.get(name) || [];
      if (name !== "messageCreate") {
        const d = args[0] || {};
        ctx.effects.events.push(
          name === "blacklistAdd"
            ? `${name} cible=${d.target?.id} auteur=${d.author?.id} type=${d.type} raison=« ${d.reason} » bannis=${d.bannedCount} échecs=${d.failedCount}`
            : name
        );
      }
      for (const l of [...list]) {
        if (l.once) list.splice(list.indexOf(l), 1);
        ctx.pending.push(ctx.guard(() => l.fn(...args)));
      }
      return list.length > 0;
    },
  };
  ctx.client = client;

  return ctx;
}

// Message tapé par une personne dans le salon principal.
function makeUserMessage(ctx, author, content) {
  const mentioned = [...content.matchAll(/<@!?(\d{17,20})>/g)]
    .map((m) => ctx.users.get(m[1]))
    .filter(Boolean);
  const message = {
    id: ctx.nextId(),
    content,
    author,
    member: { id: author.id, user: author, displayName: author.displayName },
    channel: ctx.mainChannel,
    channelId: ctx.mainChannel.id,
    guild: ctx.mainChannel.guild,
    client: ctx.client,
    createdTimestamp: clock.now,
    isUser: true,
    mentions: {
      users: new Collection(mentioned.map((u) => [u.id, u])),
      roles: new Collection(),
      everyone: false,
    },
    reply: async (payload) => ctx.post(ctx.mainChannel, payload, { op: "reply", replyTo: message }),
  };
  return message;
}

function makeInteraction(ctx, message, user, { customId, componentType, values }) {
  const interaction = {
    id: ctx.nextId(),
    customId,
    componentType,
    values: values || [],
    user,
    member: { id: user.id, user },
    message,
    channel: message.channel,
    guild: message.guild,
    client: ctx.client,
    replied: false,
    deferred: false,
    isButton: () => componentType === 2,
    isStringSelectMenu: () => componentType === 3,
    async update(p) {
      const next = message.applyPayload(p);
      ctx.record("interaction.update", message, next);
      interaction.replied = true;
    },
    async reply(p) {
      interaction.replied = true;
      return ctx.post(message.channel, p, { op: "interaction.reply", ephemeralTo: user });
    },
    async deferUpdate() {
      interaction.deferred = true;
      ctx.effects.ops.push({ step: ctx.stepIndex, op: "interaction.deferUpdate", channel: message.channel.name });
    },
    async editReply(p) {
      const next = message.applyPayload(p);
      ctx.record("interaction.editReply", message, next);
    },
    async followUp(p) {
      return ctx.post(message.channel, p, { op: "interaction.followUp", ephemeralTo: user });
    },
  };
  return interaction;
}

// ------------------------------------------------------------------
// Exécution
// ------------------------------------------------------------------

async function flush(ctx) {
  for (let i = 0; i < 100; i++) {
    await new Promise((r) => setImmediate(r));
    if (!ctx.pending.length) {
      await new Promise((r) => setTimeout(r, 0));
      if (!ctx.pending.length) return;
    }
    await Promise.all(ctx.pending.splice(0));
  }
}

function findMessageWith(ctx, customId) {
  for (let i = ctx.messages.length - 1; i >= 0; i--) {
    const m = ctx.messages[i];
    if (m.isUser || !m.payload) continue;
    let found = false;
    walkComponents(m.payload.components, (c) => {
      if (c.custom_id === customId) found = true;
    });
    if (found) return m;
  }
  return null;
}

function snapshotMessage(ctx, m) {
  if (m.isUser) {
    return {
      kind: "user",
      channel: m.channel.name,
      author: { id: m.author.id, name: m.author.displayName },
      content: m.content,
    };
  }
  const limits = checkLimits(m.payload, [], "");
  return {
    kind: "bot",
    channel: m.channel.name,
    author: { id: m.author.id, name: m.author.displayName, bot: true },
    content: m.payload.content ?? null,
    components: clone(m.payload.components || []),
    embeds: clone(m.payload.embeds || []),
    flags: m.payload.flags,
    ephemeral: m.payload.ephemeral,
    visibleTo: m.visibleTo || null,
    replyTo: m.replyTo || null,
    edited: m.edited,
    deleted: Boolean(m.deleted),
    limits,
  };
}

async function runStep(ctx, step) {
  ctx.stepIndex++;
  ctx.touched = [];
  if (step.at) clock.now = step.at;
  if (step.before) await step.before(ctx);
  if (step.failSend) ctx.failNextSend = new Error(step.failSend);

  let interactionFailed = false;

  if (step.say != null) {
    const message = makeUserMessage(ctx, ctx.user(step.as), step.say);
    ctx.messages.push(message);
    ctx.touch(message);
    ctx.client.emit("messageCreate", message);
  } else if (step.click || step.select) {
    const customId = step.click || step.select.id;
    const target = findMessageWith(ctx, customId);
    if (!target) throw new Error(`Bouton/menu introuvable : ${customId}`);
    const interaction = makeInteraction(ctx, target, ctx.user(step.as), {
      customId,
      componentType: step.click ? 2 : 3,
      values: step.select ? step.select.values : undefined,
    });
    let handled = false;
    for (const c of ctx.collectors.filter((c) => c.message === target && !c.ended)) {
      handled = (await c.handle(interaction)) || handled;
    }
    if (!handled) {
      interactionFailed = true;
      ctx.effects.ops.push({ step: ctx.stepIndex, op: "interaction sans réponse", channel: target.channel.name });
    }
  } else if (step.end) {
    for (const c of ctx.collectors.filter((c) => !c.ended)) await c.stop(step.end);
  }

  await flush(ctx);
  if (ctx.failNextSend) ctx.failNextSend = null;

  return {
    caption: step.caption || "",
    hidden: Boolean(step.hidden),
    openMenu: Boolean(step.openMenu),
    action: step.say != null
      ? { type: "say", as: ctx.user(step.as).displayName, text: step.say }
      : step.click
        ? { type: "click", as: ctx.user(step.as).displayName, id: step.click }
        : step.select
          ? { type: "select", as: ctx.user(step.as).displayName, id: step.select.id, values: step.select.values }
          : { type: "end", reason: step.end },
    interactionFailed,
    messages: ctx.touched.map((m) => snapshotMessage(ctx, m)),
  };
}

// --- Fichiers de données ---

function writeData(botDir, files) {
  const dataDir = path.join(botDir, "src", "data");
  fs.rmSync(dataDir, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dataDir, name), JSON.stringify(content, null, 2));
  }
}

function readData(botDir) {
  const dataDir = path.join(botDir, "src", "data");
  const out = {};
  for (const name of fs.readdirSync(dataDir).sort()) {
    if (name.endsWith(".json")) out[name] = JSON.parse(fs.readFileSync(path.join(dataDir, name), "utf8"));
  }
  return out;
}

function listBackups(botDir) {
  const root = path.join(botDir, "src", "data", "backups");
  if (!fs.existsSync(root)) return [];
  const out = [];
  for (const day of fs.readdirSync(root).sort()) {
    for (const f of fs.readdirSync(path.join(root, day)).sort()) out.push(`${day}/${f}`);
  }
  return out;
}

function purgeModules(botDir) {
  const prefix = botDir + path.sep;
  for (const key of Object.keys(require.cache)) {
    if (key.startsWith(prefix)) delete require.cache[key];
  }
}

// Console capturée pendant un scénario (logs du bot).
function captureConsole(ctx) {
  const saved = {};
  for (const level of ["log", "info", "warn", "error", "debug"]) {
    saved[level] = console[level];
    console[level] = (...args) => {
      const line = args
        .map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : String(a)))
        .join(" ")
        .replace(ANSI, "")
        .split(ctx.botDir)
        .join("<bot>");
      ctx.effects.logs.push(line);
    };
  }
  return () => Object.assign(console, saved);
}

/**
 * Lance un scénario sur un bot (dossier botDir).
 * @returns {Promise<{ frames: object[], effects: object }>}
 */
async function runScenario({ botDir, fixture, scenario }) {
  purgeModules(botDir);
  writeData(botDir, fixture.data(scenario));
  for (const key of fixture.envKeys) delete process.env[key];
  Object.assign(process.env, fixture.env, scenario.env || {});
  clock.now = fixture.now;

  // Un scénario peut modifier les serveurs (ex : ban qui échoue sur l'un d'eux).
  const scenarioFixture = scenario.guilds ? { ...fixture, guilds: scenario.guilds(clone(fixture.guilds)) } : fixture;
  const ctx = createContext({ fixture: scenarioFixture, botDir });
  ctx.botRequire = (rel) => require(path.join(botDir, rel));
  const restore = captureConsole(ctx);

  try {
    require(path.join(botDir, "src", "handlers", "commandHandler.js"))(ctx.client);
    require(path.join(botDir, "src", "handlers", "eventHandler.js"))(ctx.client);
    const emojisModule = path.join(botDir, "src", "utils", "emojis.js");
    if (fs.existsSync(emojisModule)) await require(emojisModule).loadEmojis(ctx.client);
    ctx.effects.logs.length = 0; // les logs de chargement diffèrent forcément

    if (scenario.setup) await scenario.setup(ctx);

    const frames = [];
    for (const step of scenario.steps) frames.push(await runStep(ctx, step));

    ctx.effects.data = readData(botDir);
    ctx.effects.backups = listBackups(botDir);
    return { frames, effects: ctx.effects, emojiFiles: ctx.emojiFiles || 0 };
  } finally {
    restore();
  }
}

// Différences de FONCTIONNEMENT entre deux exécutions (même scénario).
function compareEffects(a, b) {
  const diffs = [];
  const keys = ["data", "backups", "calls", "events", "collectors", "errors"];
  for (const key of keys) {
    if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) diffs.push(key);
  }
  const ops = (e) => e.ops.map((o) => JSON.stringify([o.step, o.op, o.channel, o.ephemeral, o.interactive, o.pings]));
  if (JSON.stringify(ops(a)) !== JSON.stringify(ops(b))) diffs.push("ops");
  // Logs console : on ignore la pile d'appels d'une erreur (numéros de
  // lignes différents d'un fichier à l'autre).
  const logs = (e) => e.logs.map((l) => l.split("\n")[0]);
  if (JSON.stringify(logs(a)) !== JSON.stringify(logs(b))) diffs.push("logs");
  return diffs;
}

module.exports = { installClock, clock, runScenario, compareEffects, interactiveSummary };
