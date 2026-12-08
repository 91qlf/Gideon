// blacklist-bot/apercu/outils/rendu.js
// Transforme les résultats du simulateur en une page HTML autonome
// (apercu.html) qui imite l'affichage de Discord en thème sombre, avec les
// couleurs et tailles relevées sur les captures de Looks. Optionnellement,
// exporte une photo PNG par commande, avec tous ses cas (apercu/photos/).

"use strict";

const fs = require("fs");
const path = require("path");
const { fixture, COMMANDS, NOW, USERS, ROLES, BOT, HELP_IMAGE } = require("./scenarios");
const { EMOJIS } = require("./emojis");

// ------------------------------------------------------------------
// Ressources (emojis, avatars, bannière) en data-URI, déclarées une fois
// dans le CSS
// ------------------------------------------------------------------

const PALETTE = ["#e8a33d", "#3ba55d", "#5865f2", "#eb459e", "#d9534f", "#9b59b6", "#1abc9c", "#f47b67", "#3498db", "#7f8c8d"];

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function svgUri(svg) {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function avatarSvg(user) {
  const color = PALETTE[Number(BigInt(user.id) % BigInt(PALETTE.length))];
  const letter = (user.globalName || user.username || "?")[0].toUpperCase();
  return svgUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">` +
      `<rect width="128" height="128" fill="${color}"/>` +
      `<text x="64" y="64" dy=".35em" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="60" font-weight="700" fill="#fff">${esc(letter)}</text>` +
      `</svg>`
  );
}

const BANNER = svgUri(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="300" viewBox="0 0 1100 300">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d2452"/><stop offset="1" stop-color="#55267a"/></linearGradient></defs>` +
    `<rect width="1100" height="300" fill="url(#g)"/>` +
    `<circle cx="960" cy="40" r="170" fill="#fff" opacity=".06"/><circle cx="1050" cy="270" r="110" fill="#fff" opacity=".05"/>` +
    `<text x="64" y="150" font-family="Inter, Arial, sans-serif" font-size="64" font-weight="800" fill="#fff">Bannière du help</text>` +
    `<text x="66" y="202" font-family="Inter, Arial, sans-serif" font-size="27" fill="#ffffff" opacity=".72">Exemple d'image configurée avec &amp;helpimage</text>` +
    `</svg>`
);

function pngUri(file) {
  return `data:image/png;base64,${fs.readFileSync(file).toString("base64")}`;
}

// ------------------------------------------------------------------
// Dates (comme Discord en français, fuseau de Paris)
// ------------------------------------------------------------------

const TZ = "Europe/Paris";

function formatTimestamp(ts, style) {
  const d = new Date(ts * 1000);
  const fmt = (o) => new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, ...o }).format(d);
  switch (style) {
    case "t":
      return fmt({ hour: "2-digit", minute: "2-digit" });
    case "T":
      return fmt({ hour: "2-digit", minute: "2-digit", second: "2-digit" });
    case "d":
      return fmt({ day: "2-digit", month: "2-digit", year: "numeric" });
    case "D":
      return fmt({ day: "numeric", month: "long", year: "numeric" });
    case "F":
      return `${fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" })} ${fmt({ hour: "2-digit", minute: "2-digit" })}`;
    case "R":
      return relative(ts * 1000 - NOW);
    case "f":
    default:
      return `${fmt({ day: "numeric", month: "long", year: "numeric" })} ${fmt({ hour: "2-digit", minute: "2-digit" })}`;
  }
}

function relative(ms) {
  const s = Math.round(ms / 1000);
  const a = Math.abs(s);
  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "always" });
  let out;
  if (a < 45) return s >= 0 ? "dans quelques secondes" : "il y a quelques secondes";
  if (a < 45 * 60) out = rtf.format(Math.round(s / 60), "minute");
  else if (a < 22 * 3600) out = rtf.format(Math.round(s / 3600), "hour");
  else if (a < 26 * 86400) out = rtf.format(Math.round(s / 86400), "day");
  else if (a < 320 * 86400) out = rtf.format(Math.round(s / (30 * 86400)), "month");
  else out = rtf.format(Math.round(s / (365 * 86400)), "year");
  return out
    .replace(/\b1 minute\b/, "une minute")
    .replace(/\b1 heure\b/, "une heure")
    .replace(/\b1 jour\b/, "un jour")
    .replace(/\b1 mois\b/, "un mois")
    .replace(/\b1 an\b/, "un an");
}

function messageTime() {
  return `Aujourd'hui à ${formatTimestamp(Math.floor(NOW / 1000), "t")}`;
}

// ------------------------------------------------------------------
// Markdown Discord (le sous-ensemble utilisé par le bot)
// ------------------------------------------------------------------

const USER_BY_ID = new Map([...USERS, BOT].map((u) => [u.id, u]));
const ROLE_BY_ID = new Map(ROLES.map((r) => [r.id, r]));
const CHANNEL_BY_ID = new Map(fixture.channels.map((c) => [c.id, c]));
const EMOJI_NAMES = new Set(EMOJIS.map((e) => e.name));

function emojiSpan(name, extra = "") {
  if (!EMOJI_NAMES.has(name)) return `<span class="emoji missing ${extra}" title="${esc(name)}"></span>`;
  return `<span class="emoji e-${esc(name)} ${extra}" title=":${esc(name)}:"></span>`;
}

function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

const INLINE =
  /(`[^`\n]+`)|<(a?):(\w+):(\d+)>|<@!?(\d{17,20})>|<@&(\d{17,20})>|<#(\d{17,20})>|<t:(-?\d+)(?::([tTdDfFR]))?>|(https?:\/\/[^\s<>]+)|(\*\*)/g;

function inline(text) {
  let out = "";
  let last = 0;
  let bold = false;
  INLINE.lastIndex = 0;
  let m;
  while ((m = INLINE.exec(text))) {
    out += esc(text.slice(last, m.index));
    last = INLINE.lastIndex;
    if (m[1]) out += `<code>${esc(m[1].slice(1, -1))}</code>`;
    else if (m[3]) out += emojiSpan(m[3]);
    else if (m[5]) {
      const u = USER_BY_ID.get(m[5]);
      out += `<span class="mention">@${esc(u ? u.globalName || u.username : "utilisateur-inconnu")}</span>`;
    } else if (m[6]) {
      const r = ROLE_BY_ID.get(m[6]);
      const color = r ? r.color : "#c9cdfb";
      out += `<span class="mention role" style="color:${color};background:${hexToRgba(color, 0.12)}">@${esc(r ? r.name : "rôle-inconnu")}</span>`;
    } else if (m[7]) {
      const c = CHANNEL_BY_ID.get(m[7]);
      out += `<span class="mention">#${esc(c ? c.name : "salon-inconnu")}</span>`;
    } else if (m[8]) out += `<span class="tstamp">${esc(formatTimestamp(Number(m[8]), m[9] || "f"))}</span>`;
    else if (m[10]) out += `<span class="link">${esc(m[10])}</span>`;
    else if (m[11]) {
      out += bold ? "</strong>" : "<strong>";
      bold = !bold;
    }
  }
  out += esc(text.slice(last));
  if (bold) out += "</strong>";
  return out;
}

function renderLines(lines) {
  return lines
    .map((line) => {
      if (/^# /.test(line)) return `<h1>${inline(line.slice(2))}</h1>`;
      if (/^## /.test(line)) return `<h2>${inline(line.slice(3))}</h2>`;
      if (/^### /.test(line)) return `<h3>${inline(line.slice(4))}</h3>`;
      if (/^-# /.test(line)) return `<div class="sub">${inline(line.slice(3))}</div>`;
      if (line.trim() === "") return `<div class="blank"></div>`;
      return `<div class="line">${inline(line)}</div>`;
    })
    .join("");
}

function markdown(src) {
  const lines = String(src).split("\n");
  let html = "";
  let quote = [];
  let plain = [];
  const flushPlain = () => {
    if (plain.length) html += renderLines(plain);
    plain = [];
  };
  const flushQuote = () => {
    if (quote.length) html += `<blockquote>${renderLines(quote)}</blockquote>`;
    quote = [];
  };
  for (const line of lines) {
    if (line.startsWith("> ") || line === ">") {
      flushPlain();
      quote.push(line.slice(2));
    } else {
      flushQuote();
      plain.push(line);
    }
  }
  flushPlain();
  flushQuote();
  return html;
}

// ------------------------------------------------------------------
// Composants
// ------------------------------------------------------------------

const CHEVRON =
  '<svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

function emojiObj(e, cls) {
  if (!e) return "";
  if (e.id) return emojiSpan(e.name, cls);
  return `<span class="uemoji ${cls}">${esc(e.name)}</span>`;
}

function mediaUrl(url) {
  const avatar = /^https:\/\/cdn\.discordapp\.com\/avatars\/(\d+)\//.exec(url);
  if (avatar) return { cls: `u-${avatar[1]}` };
  if (url === HELP_IMAGE) return { src: BANNER };
  return { src: "" };
}

function button(c) {
  const styles = { 1: "primary", 2: "secondary", 3: "success", 4: "danger", 5: "link" };
  const label = c.label ? `<span class="b-l">${esc(c.label)}</span>` : "";
  return `<span class="btn ${styles[c.style] || "secondary"}${c.disabled ? " dis" : ""}${!c.label ? " icon-only" : ""}">${emojiObj(c.emoji, "b-e")}${label}</span>`;
}

function select(c, frame) {
  const chosen = (c.options || []).find((o) => o.default);
  const value = chosen
    ? `${emojiObj(chosen.emoji, "s-e")}<span class="s-v">${esc(chosen.label)}</span>`
    : `<span class="s-p">${esc(c.placeholder || "Fais un choix")}</span>`;
  let menu = "";
  if (frame && frame.openMenu && !c.disabled) {
    menu =
      `<div class="s-menu">` +
      (c.options || [])
        .map(
          (o) =>
            `<div class="s-opt${o.default ? " on" : ""}">${emojiObj(o.emoji, "s-oe")}<div><div class="s-ol">${esc(o.label)}</div>` +
            (o.description ? `<div class="s-od">${esc(o.description)}</div>` : "") +
            `</div></div>`
        )
        .join("") +
      `</div>`;
  }
  return `<div class="sel-wrap"><div class="sel${c.disabled ? " dis" : ""}${menu ? " open" : ""}">${value}${CHEVRON}</div>${menu}</div>`;
}

function component(c, frame) {
  switch (c.type) {
    case 17:
      return `<div class="ctr">${(c.components || []).map((x) => component(x, frame)).join("")}</div>`;
    case 10:
      return `<div class="td">${markdown(c.content)}</div>`;
    case 14:
      return `<div class="sep${c.divider === false ? " invisible" : ""}${c.spacing === 2 ? " large" : ""}"></div>`;
    case 9:
      return (
        `<div class="sec"><div class="sec-t">${(c.components || []).map((x) => component(x, frame)).join("")}</div>` +
        `<div class="sec-a">${c.accessory ? component(c.accessory, frame) : ""}</div></div>`
      );
    case 11: {
      const m = mediaUrl(c.media.url);
      return m.cls ? `<div class="thumb img ${m.cls}"></div>` : `<img class="thumb" src="${m.src}" alt="">`;
    }
    case 12:
      return `<div class="gal">${(c.items || [])
        .map((it) => {
          const m = mediaUrl(it.media.url);
          return m.cls ? `<div class="gal-i img ${m.cls}"></div>` : `<img class="gal-i" src="${m.src}" alt="">`;
        })
        .join("")}</div>`;
    case 1:
      return `<div class="row">${(c.components || []).map((x) => component(x, frame)).join("")}</div>`;
    case 2:
      return button(c);
    case 3:
      return select(c, frame);
    default:
      return `<div class="unknown">[composant ${c.type}]</div>`;
  }
}

// ------------------------------------------------------------------
// Messages
// ------------------------------------------------------------------

function avatar(userId, cls = "av") {
  if (userId === BOT.id) return `<div class="${cls} botav">${emojiSpan("blsys", "botav-e")}</div>`;
  return `<div class="${cls} img u-${userId}"></div>`;
}

function header(author, bot) {
  return (
    `<div class="hd"><span class="un">${esc(author.name)}</span>` +
    (bot ? `<span class="app">APP</span>` : "") +
    `<span class="time">${esc(messageTime())}</span></div>`
  );
}

function message(m, frame) {
  if (m.kind === "user") {
    return (
      `<div class="msg"><div class="msg-in">${avatar(m.author.id)}<div class="mc">${header(m.author, false)}` +
      `<div class="user-text">${inline(m.content)}</div></div></div></div>`
    );
  }
  const reply = m.replyTo
    ? `<div class="rep"><span class="rep-l"></span>${avatar(USERS.find((u) => u.globalName === m.replyTo.name)?.id, "rep-av")}<span class="rep-n">@${esc(m.replyTo.name)}</span><span class="rep-c">${inline(m.replyTo.content)}</span></div>`
    : "";
  const content = m.content ? `<div class="plain">${markdown(m.content)}</div>` : "";
  const comps = (m.components || []).map((c) => component(c, frame)).join("");
  const eph = m.ephemeral
    ? `<div class="eph"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg>` +
      `Vous seul·e pouvez voir ce message · <span class="link">Ignorer le message</span></div>`
    : "";
  const edited = m.edited && !m.ephemeral ? `<div class="edited">(modifié)</div>` : "";
  return (
    `<div class="msg${m.ephemeral ? " ephm" : ""}${reply ? " withrep" : ""}">${reply}<div class="msg-in">${avatar(m.author.id)}<div class="mc">${header(m.author, true)}` +
    `${content}<div class="comps">${comps}</div>${edited}${eph}</div></div></div>`
  );
}

// Contenu du salon après une étape : messages du bot (et de la personne),
// ou une note quand le bot ne répond rien.
function chatHtml(frame) {
  let html = "";
  let channel = null;
  for (const m of frame.messages) {
    if (m.channel !== channel) {
      if (channel !== null || m.channel !== "commandes") html += `<div class="chan"># ${esc(m.channel)}</div>`;
      channel = m.channel;
    }
    html += message(m, frame);
  }
  if (frame.action.type === "say" && !frame.messages.some((m) => m.kind === "bot")) {
    html += `<div class="noreply">Le bot ne répond rien.</div>`;
  }
  if (frame.interactionFailed) {
    html += `<div class="noreply">Rien ne se passe : Discord affiche « Échec de l'interaction » à la personne qui a cliqué.</div>`;
  }
  return html;
}

// « Iris tape &bl @Zephyr … », « Nova clique sur « Confirmer » »…
function actionHtml(frame) {
  const a = frame.action;
  let what;
  if (a.type === "say") {
    what = `tape <code>${esc(a.text.replace(/<@!?(\d+)>/g, (s, id) => `@${USER_BY_ID.get(id)?.globalName ?? id}`))}</code>`;
  } else if (a.type === "click") {
    if (/_confirm$/.test(a.id)) what = "clique sur « Confirmer »";
    else if (/_cancel$/.test(a.id)) what = "clique sur « Annuler »";
    else if (/_next_\d+$/.test(a.id)) what = "clique sur ›";
    else if (/_prev_\d+$/.test(a.id)) what = "clique sur ‹";
    else what = "clique sur un bouton";
  } else if (a.type === "select") {
    what = "choisit dans le menu";
  } else {
    what = "délai écoulé";
  }
  return `${a.as ? `${esc(a.as)} ` : ""}${what}`;
}

function frameHtml(frame, index) {
  return (
    `<div class="frame"><div class="cap"><span class="num">${index}</span>` +
    `<span class="cap-t">${esc(frame.caption || "")}</span><span class="cap-a">${actionHtml(frame)}</span></div>` +
    `<div class="chat">${chatHtml(frame)}</div></div>`
  );
}

function framesHtml(frames) {
  let n = 0;
  return frames
    .filter((f) => !f.hidden)
    .map((f) => frameHtml(f, ++n))
    .join("");
}

// ------------------------------------------------------------------
// Page
// ------------------------------------------------------------------

function css(emojiDir) {
  const emojiCss = EMOJIS.map(
    (e) => `.e-${e.name}{background-image:url("${pngUri(path.join(emojiDir, `${e.name}.png`))}")}`
  ).join("\n");
  const userCss = [...USERS].map((u) => `.u-${u.id}{background-image:url("${avatarSvg(u)}")}`).join("\n");
  return `${emojiCss}\n${userCss}\n${BASE_CSS}`;
}

const BASE_CSS = `
*{box-sizing:border-box}
:root{
  --page:#0e0e10;--card:#151518;--card-border:#26262b;
  --chat:#1a1a1e;--ctr:#242429;--ctr-border:#313137;--sep:#3a3a40;
  --text:#efeff1;--strong:#fbfbfb;--muted:#abacb2;--qbar:#474851;
  --btn:#313137;--btn-border:#3a3a40;--danger:#d83c3e;--primary:#5865f2;--success:#248046;
  --sel:#1f1f24;--sel-border:#37373c;--code:#282938;--code-border:#3e3e4c;
  --mention:#c9cdfb;--mention-bg:rgba(88,101,242,.3);--time:#81828a;--link:#00a8fc;
}
body{margin:0;background:var(--page);color:var(--text);font-family:"gg sans","Inter Display","Inter","Noto Sans",Arial,sans-serif;font-size:14px;-webkit-font-smoothing:antialiased}
.page{max-width:860px;margin:0 auto;padding:32px 20px 80px}
a{color:var(--link);text-decoration:none}
code{font-family:"Consolas","DejaVu Sans Mono",monospace;font-size:.85em;background:var(--code);border:1px solid var(--code-border);border-radius:4px;padding:0 .25em}
.top h1{font-size:28px;margin:0 0 6px;color:var(--strong)}
.top p{color:var(--muted);margin:6px 0;line-height:1.5}
.pill{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;margin-right:6px}
.pill.wait{background:#3b2f12;color:#f0b232}
.pill.ok{background:#16301f;color:#57d28a}
.pill.var{background:#2a2350;color:#b3a8ff}
.stats{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}
.stat{background:var(--card);border:1px solid var(--card-border);border-radius:10px;padding:10px 14px}
.stat b{display:block;font-size:20px;color:var(--strong)}
.stat span{color:var(--muted);font-size:12px}
.toc{display:flex;flex-wrap:wrap;gap:6px;margin:18px 0 8px}
.toc a{display:inline-flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--card-border);border-radius:8px;padding:5px 9px;color:var(--text);font-size:13px}
.toc .emoji{width:18px;height:18px}
h2.sec-title{display:flex;align-items:center;gap:12px;font-size:22px;color:var(--strong);margin:48px 0 4px}
h2.sec-title .emoji{width:34px;height:34px}
.sec-desc{color:var(--muted);margin:0 0 14px}
.scenario{background:var(--card);border:1px solid var(--card-border);border-radius:14px;padding:18px;margin:14px 0}
.sc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.sc-title{font-size:16px;font-weight:700;color:var(--strong)}
.sc-desc{color:var(--muted);margin:4px 0 0;line-height:1.45}
.badge{flex:none;font-size:11.5px;font-weight:600;border-radius:999px;padding:3px 9px;white-space:nowrap}
.badge.ok{background:#16301f;color:#57d28a}
.badge.var{background:#2a2350;color:#b3a8ff}
.badge.ko{background:#3d1a1a;color:#ff8a8a}
.frame{margin-top:14px}
.cap{display:flex;align-items:baseline;gap:8px;margin:0 0 6px;flex-wrap:wrap}
.num{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:#2b2b31;color:var(--muted);font-size:11px;font-weight:700}
.cap-t{font-weight:600;color:var(--text)}
.cap-a{color:var(--time);font-size:12.5px}
.chat{background:var(--chat);border-radius:10px;padding:10px 0 12px;overflow:hidden}
.chan{color:var(--muted);font-weight:600;font-size:12px;padding:10px 16px 2px;border-top:1px solid #26262b;margin-top:8px}
.chan:first-child{border-top:0;margin-top:0;padding-top:2px}
.noreply{color:var(--time);font-style:italic;padding:4px 16px 0 72px;font-size:13px}
details.avant{margin-top:14px}
details.avant summary{cursor:pointer;color:var(--muted);font-size:13px}
details.avant .frame .chat{opacity:.95}

/* --- Messages façon Discord --- */
.msg{position:relative;padding:6px 16px 4px 16px}
.msg-in{display:flex;gap:16px}
.msg-in .av{flex:none;width:40px;height:40px;border-radius:50%;background-size:cover;margin-top:2px}
.img{background-size:cover;background-position:center}
.botav{background:#5865f2;display:flex;align-items:center;justify-content:center}
.botav-e{width:24px!important;height:24px!important}
.mc{min-width:0;flex:1}
.hd{display:flex;align-items:center;gap:0;height:22px}
.un{font-size:16px;font-weight:600;color:var(--strong)}
.app{background:#5865f2;color:#fff;font-size:10px;font-weight:700;border-radius:4px;padding:0 4px;height:15px;line-height:15px;margin-left:6px;letter-spacing:.02em}
.time{color:var(--time);font-size:12px;margin-left:8px}
.user-text{font-size:16px;line-height:1.375;color:#dbdee1;word-break:break-word}
.user-text code{font-size:13.5px}
.comps{display:flex;flex-direction:column;gap:8px;margin-top:4px;align-items:flex-start}
.plain{font-size:16px;line-height:1.375;color:#dbdee1}
.edited{color:var(--time);font-size:10px;margin-top:4px}
.ephm{background:rgba(88,101,242,.06)}
.eph{display:flex;align-items:center;gap:6px;color:#949ba4;font-size:12px;margin-top:6px}
.rep{display:flex;align-items:center;gap:6px;margin:0 0 4px 20px;font-size:13px;color:#b5bac1;position:relative;height:20px}
.rep-l{width:34px;height:12px;border-left:2px solid #4e5058;border-top:2px solid #4e5058;border-top-left-radius:6px;margin-top:10px}
.rep-av{width:16px;height:16px;border-radius:50%}
.rep-n{color:#dbdee1;font-weight:600}
.rep-c{color:#b5bac1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* --- Components V2 --- */
.ctr{background:var(--ctr);border:1px solid var(--ctr-border);border-radius:8px;padding:16px;display:flex;flex-direction:column;gap:8px;width:fit-content;max-width:600px;min-width:0}
.comps > .td{max-width:600px}
.td{font-size:14px;line-height:1.375;color:var(--text);word-wrap:break-word;overflow-wrap:anywhere;min-width:0}
.td h1{font-size:24px;line-height:1.375;font-weight:700;color:var(--strong);margin:16px 0 8px}
.td h2{font-size:20px;line-height:1.375;font-weight:700;color:var(--strong);margin:16px 0 8px}
.td h3{font-size:16px;line-height:1.375;font-weight:700;color:var(--strong);margin:16px 0 8px}
.td > :first-child{margin-top:0}
.td > :last-child{margin-bottom:0}
.td strong{font-weight:700}
.td .sub{font-size:12px;line-height:1.375;color:var(--muted)}
.td .sub code{font-size:11px}
.td .blank{height:19.25px}
.td blockquote{margin:4px 0;padding:0 0 0 12px;border-left:4px solid var(--qbar);border-radius:4px;color:var(--muted)}
.td blockquote:last-child{margin-bottom:4px}
.td blockquote:first-child{margin-top:4px}
.mention{background:var(--mention-bg);color:var(--mention);border-radius:3px;padding:0 2px;font-weight:500}
.tstamp{background:rgba(255,255,255,.08);border-radius:3px;padding:0 2px}
.link{color:var(--link)}
.emoji{display:inline-block;width:1.375em;height:1.375em;background-size:contain;background-repeat:no-repeat;background-position:center;vertical-align:bottom}
.emoji.missing{background:#444;border-radius:4px}
.sep{height:1px;background:var(--sep);width:100%}
.sep.invisible{background:transparent}
.sep.large{margin:8px 0}
.sec{display:flex;gap:16px;align-items:flex-start}
.sec-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px}
.thumb{width:85px;height:85px;border-radius:8px;flex:none;display:block}
.gal{width:100%;border-radius:8px;overflow:hidden}
.gal-i{display:block;width:100%;max-width:566px;border-radius:8px}
.row{display:flex;flex-wrap:wrap;gap:8px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border-radius:8px;font-size:14px;font-weight:600;color:var(--strong);background:var(--btn);border:1px solid var(--btn-border);white-space:nowrap}
.btn.icon-only{padding:0 9px;min-width:40px}
.btn.primary{background:var(--primary);border-color:var(--primary)}
.btn.danger{background:var(--danger);border-color:var(--danger)}
.btn.success{background:var(--success);border-color:var(--success)}
.btn.dis{opacity:.5}
.b-e{width:18px!important;height:18px!important}
.sel-wrap{width:400px;max-width:100%}
.sel{display:flex;align-items:center;gap:8px;height:40px;padding:0 10px 0 12px;background:var(--sel);border:1px solid var(--sel-border);border-radius:8px;font-size:16px;font-weight:500}
.sel.open{border-bottom-left-radius:0;border-bottom-right-radius:0}
.sel .chev{margin-left:auto;color:var(--text);flex:none}
.sel.dis{opacity:.5}
.s-v{color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.s-p{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.s-e{width:20px!important;height:20px!important;flex:none}
.s-menu{background:#232328;border:1px solid var(--sel-border);border-top:0;border-radius:0 0 8px 8px;padding:4px}
.s-opt{display:flex;align-items:center;gap:10px;padding:8px;border-radius:6px}
.s-opt.on{background:#2e2e35}
.s-oe{width:22px!important;height:22px!important;flex:none}
.s-ol{font-size:15px;font-weight:500;color:var(--text)}
.s-od{font-size:13px;color:var(--muted)}

/* --- Planche d'emojis --- */
.egrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(184px,1fr));gap:10px}
.ecard{background:var(--card);border:1px solid var(--card-border);border-radius:12px;padding:12px;display:flex;align-items:center;gap:12px}
.ebig{flex:none;width:64px;height:64px;border-radius:10px;background:var(--chat);display:flex;align-items:center;justify-content:center}
.ebig .emoji{width:48px;height:48px}
.ename{font-weight:600;color:var(--strong);font-size:13.5px}
.elabel{color:var(--muted);font-size:12px;margin-top:2px}
.esizes{display:flex;align-items:flex-end;gap:6px;margin-top:6px}
.esizes .emoji{vertical-align:baseline}
.btn.mini{height:26px;padding:0 7px;border-radius:6px}
.egroup{color:var(--muted);font-weight:600;margin:18px 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.06em}
.light{background:#ffffff;border-radius:10px;padding:12px 16px;display:flex;gap:14px;align-items:center;flex-wrap:wrap;color:#313338;margin-top:8px}
.light .emoji{width:28px;height:28px}
.note{background:var(--card);border:1px solid var(--card-border);border-left:3px solid #f0b232;border-radius:10px;padding:10px 14px;color:var(--muted);margin:12px 0;line-height:1.5}
.note b{color:var(--text)}
`;

function emojiSection() {
  const groups = [...new Set(EMOJIS.map((e) => e.group))];
  let html = `<section id="emojis"><h2 class="sec-title">Les emojis</h2><p class="sec-desc">${EMOJIS.length} emojis (PNG 128×128, blanc sur fond transparent) dans <code>apercu/emojis/</code>. Chaque icône est montrée en grand, puis aux tailles réelles de Discord : dans un titre, dans le texte, sur un bouton.</p>`;
  html += `<div id="planche-emojis">`;
  for (const g of groups) {
    html += `<div class="egroup">${esc(g)}</div><div class="egrid">`;
    for (const e of EMOJIS.filter((x) => x.group === g)) {
      html +=
        `<div class="ecard"><div class="ebig">${emojiSpan(e.name)}</div><div><div class="ename">:${esc(e.name)}:</div>` +
        `<div class="elabel">${esc(e.label)}</div><div class="esizes">` +
        `<span class="emoji e-${e.name}" style="width:33px;height:33px" title="Titre"></span>` +
        `<span class="emoji e-${e.name}" style="width:19px;height:19px" title="Texte"></span>` +
        `<span class="btn mini" title="Bouton"><span class="emoji e-${e.name}" style="width:18px;height:18px"></span></span>` +
        `</div></div></div>`;
    }
    html += `</div>`;
  }
  html += `</div>`;
  html +=
    `<div class="note"><b>Thème clair :</b> comme ceux de Looks, ces emojis sont blancs. Sur Discord en thème clair, ils se voient très peu :</div>` +
    `<div class="light">${EMOJIS.slice(0, 10).map((e) => emojiSpan(e.name)).join("")}<span style="font-size:13px">← mêmes icônes sur fond blanc</span></div>`;
  html += `</section>`;
  return html;
}

function badge(r) {
  if (r.diffs === null) return `<span class="badge var">Variante (optionnelle)</span>`;
  if (r.diffs.length) return `<span class="badge ko">Différence : ${esc(r.diffs.join(", "))}</span>`;
  return `<span class="badge ok">✓ Fonctionnement identique</span>`;
}

function page(results, emojiDir) {
  const compared = results.filter((r) => r.diffs !== null);
  const same = compared.filter((r) => r.diffs.length === 0).length;
  const frames = results.reduce((n, r) => n + r.run.frames.filter((f) => !f.hidden).length, 0);
  const warnings = results.flatMap((r) => [...r.run.effects.errors, ...r.run.effects.warnings].map((w) => `${r.scenario.id} : ${w}`));

  let body = `<div class="page"><div class="top">`;
  body += `<span class="pill wait">En attente de ta validation</span>`;
  body += `<h1>Nouveau style du bot · aperçu</h1>`;
  body +=
    `<p>Tout ce que tu vois ici est généré en faisant tourner le <b>vrai code</b> du bot (version restylée) sur un faux Discord, avec des pseudos et des ID inventés. ` +
    `Rien n'est appliqué au bot tant que tu n'as pas dit <b>oui</b>.</p>`;
  body += `<div class="stats">`;
  body += `<div class="stat"><b>${EMOJIS.length}</b><span>emojis</span></div>`;
  body += `<div class="stat"><b>${COMMANDS.filter((c) => c.id !== "erreur" && !c.variant).length}</b><span>commandes + l'erreur générique</span></div>`;
  body += `<div class="stat"><b>${results.length}</b><span>scénarios · ${frames} écrans</span></div>`;
  body += `<div class="stat"><b>${same}/${compared.length}</b><span>fonctionnement identique à l'original</span></div>`;
  body += `</div>`;
  if (warnings.length) body += `<div class="note"><b>Avertissements :</b><br>${warnings.map(esc).join("<br>")}</div>`;
  body += `<p>« Fonctionnement identique » = mêmes fichiers de données écrits, mêmes bans/débans, mêmes boutons (ids), mêmes events, mêmes pings et mêmes logs que le bot actuel, pour le même scénario. Sous chaque scénario, « Voir l'avant » montre le rendu actuel.</p>`;
  body += `<p>Les mêmes écrans existent en images, une par commande avec tous ses cas, dans <code>apercu/photos/</code>.</p>`;
  body += `<nav class="toc"><a href="#emojis">Emojis</a>${COMMANDS.map((c) => `<a href="#cmd-${c.id}">${emojiSpan(c.icon)}${esc(c.label)}</a>`).join("")}</nav>`;
  body += `</div>`;

  body += emojiSection();

  for (const cmd of COMMANDS) {
    const rs = results.filter((r) => r.scenario.command === cmd.id);
    if (!rs.length) continue;
    body += `<section id="cmd-${cmd.id}"><h2 class="sec-title">${emojiSpan(cmd.icon)}${esc(cmd.label)}</h2><p class="sec-desc">${esc(cmd.desc)}</p>`;
    for (const r of rs) {
      body +=
        `<div class="scenario" id="sc-${r.scenario.id}"><div class="sc-head"><div><div class="sc-title">${esc(r.scenario.title)}</div>` +
        `<p class="sc-desc">${esc(r.scenario.description)}</p></div>${badge(r)}</div>` +
        framesHtml(r.run.frames) +
        `</div>`;
      if (r.original) {
        body += `<details class="avant"><summary>Voir l'avant (bot actuel) pour « ${esc(r.scenario.title)} »</summary>${framesHtml(r.original.frames)}</details>`;
      }
    }
    body += `</section>`;
  }
  body += `</div>`;

  return (
    `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>Aperçu du nouveau style · bot Blacklist</title><style>${css(emojiDir)}</style></head><body>${body}</body></html>`
  );
}

// ------------------------------------------------------------------
// Photos : une image par commande, avec tous ses cas en colonnes
// ------------------------------------------------------------------

const COL_W = 720; // largeur d'une colonne : les containers gardent leurs 600 px de Discord
const COL_GAP = 16;
const PHOTO_PAD = 28;
const PHOTO_RATIO = 1.6; // 1 colonne tant que la photo fait moins de 1,6 × sa largeur en hauteur
const PHOTO_MAX_H = 2800; // au-delà (en 2 colonnes), la commande est coupée en plusieurs photos

function accessText(cmd) {
  if (!cmd.access) return "";
  if (cmd.locked) return "Accès : System+ uniquement";
  if (cmd.access === "System+") return "Accès par défaut : System+";
  return `Accès par défaut : ${cmd.access} et plus`;
}

function photoSection(cmd, results) {
  const rs = results.filter((r) => r.scenario.command === cmd.id);
  let n = 0;
  let cards = "";
  rs.forEach((r, g) => {
    const frames = r.run.frames.filter((f) => !f.hidden);
    frames.forEach((f, i) => {
      n++;
      const group =
        i === 0
          ? `<div class="grp"><span>${esc(r.scenario.title)}</span>${r.diffs === null ? `<span class="badge var">Variante (optionnelle)</span>` : ""}</div>` +
            `<div class="grp-d">${esc(r.scenario.description)}</div>`
          : "";
      cards +=
        `<div class="case" data-group="${g}">${group}<div class="cap"><span class="num">${n}</span><span class="cap-t">${esc(f.caption)}</span></div>` +
        `<div class="cap-a">${actionHtml(f)}</div><div class="chat">${chatHtml(f)}</div></div>`;
    });
  });

  const compared = rs.filter((r) => r.diffs !== null);
  const variants = rs.filter((r) => r.diffs === null);
  const pills = [`<span class="pill plain">${n} cas</span>`];
  if (cmd.access) pills.push(`<span class="pill plain">${esc(accessText(cmd))}</span>`);
  if (compared.length) {
    pills.push(
      compared.every((r) => r.diffs.length === 0)
        ? `<span class="pill ok">✓ Fonctionnement identique au bot actuel</span>`
        : `<span class="pill ko">Différence de fonctionnement</span>`
    );
  }
  if (variants.length) pills.push(`<span class="pill var">${compared.length ? "+ variante optionnelle" : "Variante optionnelle"}</span>`);

  return (
    `<section class="photo" id="ph-${cmd.id}">` +
    `<header class="ph-head"><div class="ph-icon">${emojiSpan(cmd.icon)}</div><div><div class="ph-title">${esc(cmd.label)}<span class="ph-part"></span></div>` +
    `<div class="ph-desc">${esc(cmd.desc)}</div></div></header>` +
    `<div class="ph-pills">${pills.join("")}</div>` +
    `<div class="cases">${cards}</div>` +
    `<footer class="ph-foot">Nouveau style, pas encore appliqué · rendu obtenu en faisant tourner le vrai code du bot · pseudos et ID fictifs</footer>` +
    `</section>`
  );
}

const PHOTO_CSS = `
body.photos{background:#08080a}
.photo{background:var(--page);padding:${PHOTO_PAD}px;margin:0 0 40px;width:${COL_W + 2 * PHOTO_PAD}px}
.ph-head{display:flex;align-items:center;gap:16px}
.ph-icon{flex:none;width:64px;height:64px;border-radius:14px;background:var(--ctr);border:1px solid var(--ctr-border);display:flex;align-items:center;justify-content:center}
.ph-icon .emoji{width:40px;height:40px}
.ph-title{font-size:30px;font-weight:800;color:var(--strong);line-height:1.15}
.ph-part{color:var(--muted);font-weight:600}
.ph-desc{color:var(--muted);font-size:15px;margin-top:4px}
.ph-pills{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 20px}
.ph-pills .pill{margin:0;font-size:12.5px;padding:4px 11px}
.pill.plain{background:var(--card);border:1px solid var(--card-border);color:var(--text)}
.pill.ko{background:#3d1a1a;color:#ff8a8a}
.cases{column-gap:${COL_GAP}px;column-fill:balance}
.case{display:block;break-inside:avoid;background:var(--card);border:1px solid var(--card-border);border-radius:12px;padding:12px;margin:0 0 ${COL_GAP}px}
.case .cap{margin:0}
.case .cap-a{color:var(--time);font-size:12.5px;margin:2px 0 8px 28px}
.grp{display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9a9ba2}
.grp .badge{text-transform:none;letter-spacing:0}
.grp-d{color:var(--time);font-size:12.5px;margin:2px 0 10px;line-height:1.4}
.ph-foot{color:var(--time);font-size:12px}
`;

function photosPage(results, emojiDir) {
  const sections = COMMANDS.map((c) => photoSection(c, results)).join("");
  return (
    `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">` +
    `<title>Photos par commande · bot Blacklist</title><style>${css(emojiDir)}${PHOTO_CSS}</style></head>` +
    `<body class="photos">${sections}</body></html>`
  );
}

// Met en page la photo d'une commande (dans le navigateur) : 1 colonne si
// elle est courte, sinon 2. Si elle reste trop haute, elle est coupée en
// plusieurs photos (1/2, 2/2…), sans jamais couper un groupe de cas.
// Renvoie la liste des photos à capturer.
async function layoutPhoto(pageObj, id) {
  return pageObj.evaluate(
    ({ id, COL_W, COL_GAP, PHOTO_PAD, PHOTO_RATIO, PHOTO_MAX_H }) => {
      const el = document.getElementById(id);
      const setColumns = (section, n) => {
        const width = n * COL_W + (n - 1) * COL_GAP + 2 * PHOTO_PAD;
        section.style.width = `${width}px`;
        section.querySelector(".cases").style.columnCount = String(n);
        return { id: section.id, columns: n, width, height: Math.ceil(section.getBoundingClientRect().height) };
      };

      const one = setColumns(el, 1);
      const cards = [...el.querySelectorAll(".case")];
      if (one.height <= PHOTO_RATIO * one.width || cards.length < 2) return [one];
      const two = setColumns(el, 2);
      if (two.height <= PHOTO_MAX_H) return [two];

      // Trop haute : on regroupe les cas par groupe (scénario), on mesure
      // chaque groupe sur une colonne, puis on répartit les groupes dans le
      // moins de photos possible, de tailles proches.
      setColumns(el, 1);
      const groups = [];
      for (const card of cards) {
        const h = card.getBoundingClientRect().height + COL_GAP;
        const last = groups[groups.length - 1];
        if (last && last.key === card.dataset.group) {
          last.cards.push(card);
          last.h += h;
        } else {
          groups.push({ key: card.dataset.group, cards: [card], h });
        }
      }
      const chrome = one.height - el.querySelector(".cases").getBoundingClientRect().height;
      const total = groups.reduce((sum, g) => sum + g.h, 0);
      const count = Math.ceil(total / (2 * (PHOTO_MAX_H - chrome) * 0.92));
      const target = total / count;
      const parts = [];
      let current = [];
      let sum = 0;
      for (const g of groups) {
        if (current.length && sum + g.h / 2 > target && parts.length < count - 1) {
          parts.push(current);
          current = [];
          sum = 0;
        }
        current.push(g);
        sum += g.h;
      }
      parts.push(current);

      const out = parts.map((part, i) => {
        const section = el.cloneNode(true);
        section.id = `${id}-${i + 1}`;
        section.querySelector(".ph-part").textContent = ` · ${i + 1}/${parts.length}`;
        const cases = section.querySelector(".cases");
        cases.innerHTML = "";
        for (const g of part) for (const card of g.cards) cases.appendChild(card.cloneNode(true));
        el.parentNode.insertBefore(section, el);
        return setColumns(section, 2);
      });
      el.style.display = "none";
      return out;
    },
    { id, COL_W, COL_GAP, PHOTO_PAD, PHOTO_RATIO, PHOTO_MAX_H }
  );
}

async function render({ results, apercuDir, workDir, withImages }) {
  const emojiDir = path.join(apercuDir, "emojis");
  const htmlPath = path.join(apercuDir, "apercu.html");
  fs.writeFileSync(htmlPath, page(results, emojiDir));
  console.log(`Page écrite : ${htmlPath}`);

  const photosPath = path.join(workDir, "photos.html");
  fs.writeFileSync(photosPath, photosPage(results, emojiDir));
  if (!withImages) return;

  const { chromium } = require("playwright");
  const outDir = path.join(apercuDir, "photos");
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();

  // Planche d'emojis, prise dans la page d'aperçu.
  const apercu = await browser.newPage({ viewport: { width: 860, height: 900 }, deviceScaleFactor: 2 });
  await apercu.goto(`file://${htmlPath}`);
  await apercu.evaluate(() => document.fonts.ready);
  await (await apercu.$("#planche-emojis")).screenshot({ path: path.join(outDir, "00-emojis.png") });

  // Une photo par commande.
  const photos = await browser.newPage({ viewport: { width: 3100, height: 1200 }, deviceScaleFactor: 2 });
  await photos.goto(`file://${photosPath}`);
  await photos.evaluate(() => document.fonts.ready);
  let i = 0;
  let written = 1;
  for (const cmd of COMMANDS) {
    if (!results.some((r) => r.scenario.command === cmd.id)) continue;
    i++;
    const shots = await layoutPhoto(photos, `ph-${cmd.id}`);
    for (const [k, shot] of shots.entries()) {
      const file = `${String(i).padStart(2, "0")}-${cmd.id}${shots.length > 1 ? `-${k + 1}` : ""}.png`;
      await (await photos.$(`#${shot.id}`)).screenshot({ path: path.join(outDir, file) });
      console.log(`  ${file.padEnd(24)} ${shot.columns} colonne(s), ${shot.width}×${shot.height}`);
      written++;
    }
  }
  await browser.close();
  console.log(`${written} images écrites dans ${outDir}`);

  // Compression (python3 + Pillow), facultative.
  const { spawnSync } = require("child_process");
  const done = spawnSync("python3", ["-I", path.join(__dirname, "compresser_png.py"), outDir], { stdio: "inherit" });
  if (done.status !== 0) console.log("(compression des PNG ignorée : python3 + Pillow requis)");
}

module.exports = { render, markdown, inline };
