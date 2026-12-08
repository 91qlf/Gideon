// blacklist-bot/apercu/outils/pack-emojis.js
// Pack d'emojis « style Looks » : toutes les icônes Lucide et Tabler
// (contour), dessinées exactement comme les emojis du bot (trait blanc,
// fond transparent, 128×128, même marge et même trait : voir emojis.js),
// rangées par dossier / sous-dossier, avec une sélection pour bots Discord
// et des planches d'aperçu.
//
// Usage (2 étapes) :
//   node pack-emojis.js <lucide-static/icons> <categories-lucide.json> <@tabler/icons> <sortie>
//   python3 -I decouper_pack.py <sortie>
// - categories-lucide.json : https://lucide.dev/api/categories (icône -> catégories)
// - @tabler/icons : paquet npm (icons.json + icons/outline/*.svg)
// La 1re étape rend les icônes par grilles avec Chromium (Playwright) et
// écrit les planches d'aperçu ; la 2e découpe les grilles en PNG.

"use strict";

const fs = require("fs");
const path = require("path");
const { STYLE } = require("./emojis");

const { COLOR, SIZE, VIEW, STROKE } = STYLE;
const SELECTION_DIR = "Sélection bot Discord";
const BOT_EMOJIS_DIR = path.join(__dirname, "..", "..", "source", "assets", "emojis");

// ------------------------------------------------------------------
// Classement : catégorie d'origine -> [dossier, sous-dossier]
// ------------------------------------------------------------------

const LUCIDE = {
  accessibility: ["Interface", "Accessibilité"],
  account: ["Communication & social", "Comptes & profils"],
  animals: ["Nature & météo", "Animaux"],
  arrows: ["Interface", "Flèches"],
  buildings: ["Lieux & transports", "Bâtiments"],
  charts: ["Tech & données", "Graphiques"],
  communication: ["Communication & social", "Messages & appels"],
  connectivity: ["Tech & données", "Connectivité"],
  cursors: ["Interface", "Curseurs"],
  design: ["Médias & design", "Design"],
  development: ["Tech & données", "Code & développement"],
  devices: ["Tech & données", "Appareils"],
  emoji: ["Communication & social", "Émotions"],
  files: ["Texte & fichiers", "Fichiers & documents"],
  finance: ["Argent & shopping", "Finance"],
  "food-beverage": ["Vie quotidienne", "Nourriture & boissons"],
  gaming: ["Jeux & sports", "Jeux"],
  home: ["Vie quotidienne", "Maison"],
  layout: ["Interface", "Mise en page"],
  "letters-digits": ["Texte & fichiers", "Lettres & chiffres"],
  mail: ["Communication & social", "Messages & appels"],
  math: ["Sciences & symboles", "Maths"],
  medical: ["Vie quotidienne", "Santé"],
  multimedia: ["Médias & design", "Multimédia"],
  nature: ["Nature & météo", "Nature"],
  navigation: ["Lieux & transports", "Cartes & lieux"],
  notifications: ["Interface", "Notifications"],
  people: ["Communication & social", "Personnes"],
  photography: ["Médias & design", "Photo"],
  science: ["Sciences & symboles", "Sciences"],
  security: ["Interface", "Sécurité"],
  shapes: ["Interface", "Formes"],
  shopping: ["Argent & shopping", "Shopping"],
  social: ["Communication & social", "Réseaux sociaux"],
  sports: ["Jeux & sports", "Sports"],
  sustainability: ["Nature & météo", "Nature"],
  text: ["Texte & fichiers", "Texte & mise en forme"],
  time: ["Vie quotidienne", "Temps & agenda"],
  tools: ["Vie quotidienne", "Outils"],
  transportation: ["Lieux & transports", "Transports"],
  travel: ["Lieux & transports", "Voyage"],
  weather: ["Nature & météo", "Météo"],
};

const TABLER = {
  Animals: ["Nature & météo", "Animaux"],
  Arrows: ["Interface", "Flèches"],
  Badges: ["Interface", "Badges"],
  Buildings: ["Lieux & transports", "Bâtiments"],
  Charts: ["Tech & données", "Graphiques"],
  Communication: ["Communication & social", "Messages & appels"],
  Computers: ["Tech & données", "Appareils"],
  Currencies: ["Argent & shopping", "Finance"],
  Database: ["Tech & données", "Bases de données"],
  Design: ["Médias & design", "Design"],
  Development: ["Tech & données", "Code & développement"],
  Devices: ["Tech & données", "Appareils"],
  Document: ["Texte & fichiers", "Fichiers & documents"],
  "E-commerce": ["Argent & shopping", "Shopping"],
  Electrical: ["Tech & données", "Électricité"],
  Extensions: ["Texte & fichiers", "Fichiers & documents"],
  Food: ["Vie quotidienne", "Nourriture & boissons"],
  Games: ["Jeux & sports", "Jeux"],
  Gender: ["Communication & social", "Genres"],
  Gestures: ["Communication & social", "Gestes"],
  Health: ["Vie quotidienne", "Santé"],
  Laundry: ["Vie quotidienne", "Linge"],
  Letters: ["Texte & fichiers", "Lettres & chiffres"],
  Logic: ["Sciences & symboles", "Logique"],
  Map: ["Lieux & transports", "Cartes & lieux"],
  Math: ["Sciences & symboles", "Maths"],
  Media: ["Médias & design", "Multimédia"],
  Mood: ["Communication & social", "Émotions"],
  Nature: ["Nature & météo", "Nature"],
  Numbers: ["Texte & fichiers", "Lettres & chiffres"],
  Photography: ["Médias & design", "Photo"],
  Shapes: ["Interface", "Formes"],
  Sport: ["Jeux & sports", "Sports"],
  Symbols: ["Sciences & symboles", "Symboles"],
  System: ["Interface", "Système"],
  Text: ["Texte & fichiers", "Texte & mise en forme"],
  "Version control": ["Tech & données", "Code & développement"],
  Vehicles: ["Lieux & transports", "Transports"],
  Weather: ["Nature & météo", "Météo"],
  Zodiac: ["Sciences & symboles", "Zodiaque"],
};

// Logos de marques (Tabler, « brand-… »), rangés par usage. Le reste va
// dans « Autres marques ».
const BRANDS = {
  "Réseaux sociaux & messageries": [
    "4chan", "ao3", "badoo", "bebo", "bilibili", "blogger", "bluesky", "bumble", "cohost", "deviantart", "digg",
    "dingtalk", "discord", "douban", "dribbble", "behance", "facebook", "flickr", "gravatar", "grindr", "hipchat",
    "instagram", "juejin", "kakao-talk", "kbin", "kick", "line", "linkedin", "linktree", "mastodon", "matrix",
    "medium", "meetup", "messenger", "misskey", "ok-ru", "patreon", "pinterest", "qq", "reddit", "rumble", "signal",
    "skype", "slack", "snapchat", "spacehey", "teams", "telegram", "threads", "tiktok", "tinder", "tumblr", "twitch",
    "twitter", "viber", "vimeo", "vk", "wechat", "weibo", "whatsapp", "x", "youtube", "youtube-kids", "zhihu",
    "zoom", "zulip",
  ],
  Jeux: [
    "among-us", "apple-arcade", "electronic-arts", "fortnite", "itch", "minecraft", "steam", "valorant", "xbox",
  ],
  "Musique & vidéo": [
    "apple-podcast", "audible", "bandcamp", "bandlab", "beats", "comedy-central", "deezer", "disney",
    "dolby-digital", "funimation", "google-podcasts", "hbo", "lastfm", "letterboxd", "national-geographic",
    "netease-music", "netflix", "shazam", "soundcloud", "spotify", "storytel", "ted", "tidal", "vlc",
  ],
  "Dev & tech": [
    "adonis-js", "algolia", "alpine-js", "android", "angular", "ansible", "anthropic", "apple", "arc", "astro",
    "auth0", "aws", "azure", "backbone", "bitbucket", "blender", "bootstrap", "bulma", "c-sharp", "chrome", "claude",
    "cloudflare", "codecov", "codepen", "codesandbox", "cohere", "coreos", "couchdb", "cpp", "css3", "cucumber",
    "cypress", "d3", "databricks", "dcos", "debian", "deepseek", "deno", "django", "docker", "doctrine", "edge",
    "elastic", "ember", "figma", "filezilla", "firebase", "firefox", "flutter", "framer", "framer-motion", "gatsby",
    "git", "github", "github-copilot", "gitlab", "golang", "google-gemini", "graphql", "grok", "hackerrank",
    "headlessui", "hexo", "html5", "hugging-face", "javascript", "jira", "kotlin", "laravel", "leetcode", "linqpad",
    "livewire", "mantine", "midjourney", "mongodb", "mysql", "netbeans", "nextjs", "nodejs", "notion", "npm",
    "nuxt", "openai", "opera", "php", "planetscale", "pnpm", "polymer", "powershell", "prisma", "python", "qwen",
    "radix-ui", "react", "react-native", "redhat", "redux", "rust", "safari", "sass", "sentry", "socket-io",
    "solidjs", "stability-ai", "stackoverflow", "stackshare", "storybook", "sublime-text", "supabase", "svelte",
    "swift", "symfony", "tabnine", "tailwind", "terraform", "threejs", "typescript", "ubuntu", "vercel",
    "visual-studio", "vite", "vivaldi", "vscode", "vue", "windows", "xamarin", "yarn", "zeit",
  ],
};
const BRANDS_EXCLUDED = new Set(["onlyfans"]);

// Sélection pour bots Discord (noms Lucide) : des copies, rangées par usage.
const SELECTION = {
  "Modération": [
    "ban", "shield-ban", "gavel", "hammer", "user-x", "user-minus", "user-lock", "shield-alert", "shield-check",
    "shield-x", "flag", "triangle-alert", "octagon-alert", "siren", "scale", "eye-off", "volume-x", "mic-off",
    "message-square-off", "timer-off", "clock-alert", "lock", "lock-open", "trash-2", "circle-slash", "door-open",
    "log-out", "badge-alert",
  ],
  "Membres & rôles": [
    "users", "users-round", "user", "user-round", "user-plus", "user-check", "user-cog", "user-search", "crown",
    "shield-user", "badge-check", "id-card", "contact", "tag", "tags", "star", "venetian-mask", "fingerprint",
  ],
  "Tickets & support": [
    "ticket", "ticket-check", "ticket-x", "ticket-plus", "ticket-minus", "life-buoy", "headset",
    "message-circle-question-mark", "circle-question-mark", "inbox", "mail", "send", "archive", "clipboard-list",
    "notebook-pen", "folder-open", "hand-helping", "phone-call", "messages-square",
  ],
  "Musique & vocal": [
    "music", "music-2", "music-4", "headphones", "mic", "mic-vocal", "volume", "volume-1", "volume-2", "volume-x",
    "play", "pause", "square", "skip-forward", "skip-back", "fast-forward", "rewind", "repeat", "repeat-1", "shuffle",
    "list-music", "radio", "disc-3", "audio-lines", "speaker",
  ],
  "Économie": [
    "coins", "wallet", "banknote", "credit-card", "gem", "piggy-bank", "hand-coins", "badge-dollar-sign",
    "circle-dollar-sign", "euro", "bitcoin", "trending-up", "trending-down", "chart-candlestick", "shopping-cart",
    "shopping-bag", "store", "receipt", "landmark", "vault", "package", "handshake",
  ],
  "Niveaux & récompenses": [
    "trophy", "medal", "award", "star", "sparkles", "zap", "flame", "rocket", "target", "gauge",
    "chart-column-increasing", "arrow-big-up", "circle-arrow-up", "chevrons-up", "badge-plus", "crown", "gift",
    "signal-high",
  ],
  "Giveaways & événements": [
    "gift", "party-popper", "calendar", "calendar-check", "calendar-clock", "calendar-days", "calendar-heart",
    "dice-5", "clover", "timer", "hourglass", "bell-ring", "megaphone", "cake", "ticket", "sparkle",
  ],
  "Annonces & sondages": [
    "megaphone", "bell", "bell-ring", "bell-plus", "newspaper", "vote", "chart-pie", "list-checks", "square-check",
    "circle-check-big", "message-square-text", "pin", "bookmark", "rss", "radio-tower", "thumbs-up", "thumbs-down",
  ],
  "Logs & salons": [
    "scroll-text", "file-text", "history", "clipboard-list", "hash", "message-square", "messages-square", "list",
    "logs", "notebook", "database", "server", "activity", "eye", "folder-tree", "volume-2", "lock",
  ],
  "Paramètres": [
    "settings", "cog", "sliders-horizontal", "sliders-vertical", "wrench", "toggle-left", "toggle-right",
    "key-round", "palette", "globe", "languages", "image", "link", "bot", "terminal", "code", "power", "plug",
  ],
  "Boutons & navigation": [
    "chevron-left", "chevron-right", "chevrons-left", "chevrons-right", "chevron-up", "chevron-down", "arrow-left",
    "arrow-right", "check", "x", "plus", "minus", "refresh-cw", "rotate-ccw", "undo-2", "redo-2", "house", "search",
    "funnel", "ellipsis", "menu", "list", "layout-grid", "info", "circle-alert", "circle-check", "circle-x",
    "external-link", "copy", "pencil", "save",
  ],
  "Statuts": [
    "circle", "circle-dot", "moon", "circle-minus", "circle-pause", "circle-play", "wifi", "wifi-off", "signal",
    "loader", "loader-circle", "clock", "check-check", "badge-check", "triangle-alert", "octagon-x", "power",
    "power-off", "eye", "eye-off", "zap-off",
  ],
  "Fun": [
    "smile", "laugh", "frown", "angry", "heart", "thumbs-up", "gamepad-2", "dice-6", "ghost", "skull", "cat", "dog",
    "pizza", "coffee", "cake", "sparkles", "rainbow", "cloud-lightning", "flower-2", "popcorn", "sword", "swords",
    "wand-sparkles", "bomb", "rocket",
  ],
};

// ------------------------------------------------------------------
// Outils
// ------------------------------------------------------------------

// Corps d'une icône (sans la balise <svg>), couleur forcée en blanc.
function body(file) {
  return fs
    .readFileSync(file, "utf8")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^[\s\S]*?<svg[\s\S]*?>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/currentColor/g, COLOR);
}

function svg(inner, size = SIZE) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${VIEW}" fill="none" ` +
    `stroke="${COLOR}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
  );
}

// Nom d'emoji valable pour Discord : 2 à 32 caractères, a-z 0-9 _.
const ABBR = [["horizontal", "h"], ["vertical", "v"], ["distribute", "dist"], ["dashed", "dash"], ["center", "ctr"]];
function emojiName(name) {
  let n = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  for (const [word, short] of ABBR) {
    if (n.length <= 32) break;
    n = n.replace(new RegExp(`(^|_)${word}(?=_|$)`, "g"), `$1${short}`);
  }
  if (n.length > 32) n = n.slice(0, 32).replace(/_+$/, "");
  if (n.length < 2) n = `${n}_icon`;
  return n;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ------------------------------------------------------------------
// Inventaire
// ------------------------------------------------------------------

function inventory(lucideDir, lucideCatFile, tablerDir) {
  const lucideCat = JSON.parse(fs.readFileSync(lucideCatFile, "utf8"));
  const tablerMeta = JSON.parse(fs.readFileSync(path.join(tablerDir, "icons.json"), "utf8"));

  const entries = [];
  const used = new Map(); // dossier -> noms de fichiers déjà pris
  const unknown = new Set();
  function add(dir, name, source, original, inner, png = null) {
    if (!used.has(dir)) used.set(dir, new Set());
    const taken = used.get(dir);
    let base = emojiName(name);
    let file = base;
    for (let i = 2; taken.has(file); i++) file = `${base.slice(0, 32 - String(i).length - 1)}_${i}`;
    taken.add(file);
    entries.push({ dir, file, source, original, inner, png });
  }

  // --- Lucide : un dessin = une icône (les alias sont ignorés) ---
  const lucideFiles = fs.readdirSync(lucideDir).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4));
  const lucideBody = new Map(lucideFiles.map((n) => [n, body(path.join(lucideDir, `${n}.svg`))]));
  const seen = new Set();
  const canonical = Object.keys(lucideCat)
    .filter((n) => lucideBody.has(n))
    .sort((a, b) => a.localeCompare(b));
  for (const name of canonical) {
    const inner = lucideBody.get(name);
    if (seen.has(inner)) continue;
    seen.add(inner);
    const cat = (lucideCat[name] || [])[0];
    const place = LUCIDE[cat];
    if (!place) unknown.add(`lucide:${cat}`);
    add(path.join(...(place || ["Divers", "Divers"])), name, "Lucide", name, inner);
  }

  // --- Tabler (contour) ---
  const brandOf = new Map();
  for (const [group, names] of Object.entries(BRANDS)) for (const n of names) brandOf.set(n, group);
  const tablerNames = Object.values(tablerMeta)
    .filter((i) => fs.existsSync(path.join(tablerDir, "icons", "outline", `${i.name}.svg`)))
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const icon of tablerNames) {
    const inner = body(path.join(tablerDir, "icons", "outline", `${icon.name}.svg`));
    if (icon.category === "Brand") {
      const brand = icon.name.replace(/^brand-/, "");
      if (BRANDS_EXCLUDED.has(brand)) continue;
      add(path.join("Marques", brandOf.get(brand) || "Autres marques"), brand, "Tabler", icon.name, inner);
      continue;
    }
    const place = TABLER[icon.category];
    if (!place) unknown.add(`tabler:${icon.category}`);
    add(path.join(...(place || ["Divers", "Divers"])), icon.name, "Tabler", icon.name, inner);
  }

  // --- Sélection bot Discord (copies d'icônes Lucide) ---
  const missing = [];
  for (const [group, names] of Object.entries(SELECTION)) {
    for (const name of names) {
      if (!lucideBody.has(name)) {
        missing.push(name);
        continue;
      }
      add(path.join(SELECTION_DIR, group), name, "Lucide", name, lucideBody.get(name));
    }
  }
  // --- Les 28 emojis déjà dans le bot ---
  for (const f of fs.readdirSync(BOT_EMOJIS_DIR).filter((x) => x.endsWith(".png")).sort()) {
    add(path.join(SELECTION_DIR, "Blacklist (bot actuel)"), f.slice(0, -4), "Bot", f, null, path.join(BOT_EMOJIS_DIR, f));
  }

  return { entries, missing, unknown: [...unknown] };
}

// ------------------------------------------------------------------
// Rendu
// ------------------------------------------------------------------

const COLS = 16;
const PER_GRID = COLS * COLS;

async function renderGrids(page, entries, workDir) {
  const toRender = entries.filter((e) => e.inner !== null);
  const items = [];
  for (let g = 0; g * PER_GRID < toRender.length; g++) {
    const chunk = toRender.slice(g * PER_GRID, (g + 1) * PER_GRID);
    const gridFile = `grille-${String(g).padStart(3, "0")}.png`;
    const cells = chunk
      .map((e, i) => {
        const x = (i % COLS) * SIZE;
        const y = Math.floor(i / COLS) * SIZE;
        items.push({ grid: gridFile, x, y, out: path.join(e.dir, `${e.file}.png`) });
        return `<div style="position:absolute;left:${x}px;top:${y}px;width:${SIZE}px;height:${SIZE}px">${svg(e.inner)}</div>`;
      })
      .join("");
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${cells}</body></html>`);
    await page.screenshot({
      path: path.join(workDir, gridFile),
      omitBackground: true,
      clip: { x: 0, y: 0, width: COLS * SIZE, height: Math.ceil(chunk.length / COLS) * SIZE },
    });
  }
  return items;
}

// Planches d'aperçu : fond sombre de Discord, icône + nom, 120 par page.
const SHEET_COLS = 10;
const PER_SHEET = 120;

function sheetHtml(title, subtitle, list) {
  const cells = list
    .map((e) => {
      const icon = e.png
        ? `<img src="data:image/png;base64,${fs.readFileSync(e.png).toString("base64")}" width="52" height="52">`
        : svg(e.inner, 52);
      return `<div class="c"><div class="t">${icon}</div><div class="n">${esc(e.file)}</div></div>`;
    })
    .join("");
  return (
    `<!doctype html><html><head><meta charset="utf-8"><style>` +
    `body{margin:0;background:#1a1a1e;font-family:"Inter Display","Inter","Noto Sans",Arial,sans-serif;color:#f2f3f5}` +
    `.p{padding:26px 24px 22px;width:${SHEET_COLS * 112}px}.h{font-size:22px;font-weight:700}` +
    `.s{font-size:13px;color:#949ba4;margin:5px 0 18px}.g{display:grid;grid-template-columns:repeat(${SHEET_COLS},112px)}` +
    `.c{height:112px;display:flex;flex-direction:column;align-items:center}` +
    `.t{width:72px;height:72px;border-radius:14px;background:#2b2d31;display:flex;align-items:center;justify-content:center}` +
    `.t svg,.t img{display:block}.n{margin-top:6px;width:106px;font-size:11px;line-height:13px;color:#b5bac1;` +
    `text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}` +
    `</style></head><body><div class="p"><div class="h">${esc(title)}</div><div class="s">${esc(subtitle)}</div>` +
    `<div class="g">${cells}</div></div></body></html>`
  );
}

async function renderSheets(page, entries, outDir) {
  const byDir = new Map();
  for (const e of entries) {
    if (!byDir.has(e.dir)) byDir.set(e.dir, []);
    byDir.get(e.dir).push(e);
  }
  let sheets = 0;
  for (const [dir, list] of byDir) {
    list.sort((a, b) => a.file.localeCompare(b.file));
    const pages = Math.ceil(list.length / PER_SHEET);
    for (let p = 0; p < pages; p++) {
      const part = list.slice(p * PER_SHEET, (p + 1) * PER_SHEET);
      const title = dir.split(path.sep).join(" / ");
      const subtitle =
        `${list.length} emojis` +
        (pages > 1 ? ` · page ${p + 1}/${pages} (${part[0].file} → ${part[part.length - 1].file})` : "") +
        ` · noms des fichiers sous chaque icône`;
      const file = path.join(outDir, "_Aperçus", `${dir}${pages > 1 ? ` (${p + 1} sur ${pages})` : ""}.png`);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      await page.setContent(sheetHtml(title, subtitle, part));
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: file, fullPage: true });
      sheets++;
    }
  }
  return sheets;
}

// ------------------------------------------------------------------
// Lisez-moi
// ------------------------------------------------------------------

function readme(entries) {
  const fr = (n) => n.toLocaleString("fr-FR");
  const count = (pred) => fr(entries.filter(pred).length);
  const tops = [...new Set(entries.map((e) => e.dir.split(path.sep)[0]))].sort((a, b) =>
    a === SELECTION_DIR ? -1 : b === SELECTION_DIR ? 1 : a.localeCompare(b)
  );
  let tree = "";
  for (const top of tops) {
    const inTop = entries.filter((e) => e.dir.split(path.sep)[0] === top);
    tree += `- **${top}/** (${fr(inTop.length)})\n`;
    const subs = [...new Set(inTop.map((e) => e.dir.split(path.sep)[1]))].sort((a, b) => a.localeCompare(b));
    for (const sub of subs) tree += `  - ${sub}/ (${inTop.filter((e) => e.dir.split(path.sep)[1] === sub).length})\n`;
  }
  const total = fr(entries.length);
  const selection = count((e) => e.dir.startsWith(SELECTION_DIR));
  return `# Pack d'emojis « style Looks »

${total} emojis en PNG, rangés par dossier et sous-dossier. Ils sont dessinés exactement comme les
emojis du bot Blacklist : icône au trait blanc, fond transparent, 128×128, même marge et même
épaisseur de trait.

- **${count((e) => e.source === "Lucide" && !e.dir.startsWith(SELECTION_DIR))} icônes Lucide** et
  **${count((e) => e.source === "Tabler" && !e.dir.startsWith(SELECTION_DIR))} icônes Tabler** (version contour), rangées par thème.
- **${selection} dans « ${SELECTION_DIR} »** : des copies choisies pour les usages courants d'un bot
  (modération, tickets, musique, économie…), plus les 28 emojis déjà dans le bot.
- **\`_Aperçus/\`** : une planche par sous-dossier, sur fond sombre, avec le nom de chaque emoji.
  C'est le plus simple pour choisir : les PNG étant blancs sur fond transparent, ils sont
  invisibles dans les aperçus sur fond blanc.

## Les dossiers

${tree}
## Les noms

Chaque nom de fichier est un nom d'emoji valable pour Discord (2 à 32 caractères : lettres
minuscules, chiffres et \`_\`). Quand Lucide et Tabler ont une icône du même nom dans le même
dossier, celle de Tabler porte \`_2\` à la fin : c'est un autre dessin du même objet.

## Les ajouter sur Discord

- **Pour le bot (recommandé)** : Developer Portal, puis ton application, puis **Emojis**. Jusqu'à
  2 000 emojis, utilisables par le bot sur tous les serveurs. Le bot Blacklist importe déjà tout
  seul les siens depuis \`assets/emojis/\`.
- **Pour un serveur** : Paramètres du serveur, puis **Emoji**. Le nombre de places dépend du niveau
  de boost du serveur.

Comme chez Looks, les icônes sont blanches : on les voit mal en thème clair.

## Licences

- Icônes **Lucide** : licence ISC (\`LICENCES/lucide.txt\`).
- Icônes **Tabler** : licence MIT (\`LICENCES/tabler.txt\`).

Elles sont libres d'usage, y compris dans un bot. Les logos du dossier \`Marques/\` restent la
propriété de leurs marques : utilise-les seulement pour les désigner (par exemple un lien vers un
compte YouTube ou un serveur Discord).

## Regénérer le pack

Voir \`blacklist-bot/apercu/outils/pack-emojis.js\` (rendu avec Chromium) puis \`decouper_pack.py\`
(découpe en PNG).
`;
}

// ------------------------------------------------------------------

async function main() {
  const [lucideDir, lucideCatFile, tablerDir, outDir] = process.argv.slice(2);
  if (!outDir) {
    console.error("Usage : node pack-emojis.js <lucide-static/icons> <categories-lucide.json> <@tabler/icons> <sortie>");
    process.exit(1);
  }
  const { entries, missing, unknown } = inventory(lucideDir, lucideCatFile, tablerDir);
  if (missing.length) console.log(`Sélection : icônes Lucide introuvables : ${missing.join(", ")}`);
  if (unknown.length) console.log(`Catégories sans dossier (rangées dans Divers) : ${unknown.join(", ")}`);
  console.log(`${entries.length} emojis à produire.`);
  if (process.argv.includes("--verifier")) {
    const perDir = {};
    for (const e of entries) perDir[e.dir] = (perDir[e.dir] || 0) + 1;
    for (const [dir, n] of Object.entries(perDir).sort()) console.log(`  ${String(n).padStart(5)}  ${dir}`);
    return;
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  const workDir = path.join(outDir, ".travail");
  fs.mkdirSync(workDir, { recursive: true });

  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const gridPage = await browser.newPage({ viewport: { width: COLS * SIZE, height: COLS * SIZE }, deviceScaleFactor: 1 });
  const items = await renderGrids(gridPage, entries, workDir);
  const copies = entries
    .filter((e) => e.png)
    .map((e) => ({ copy: e.png, out: path.join(e.dir, `${e.file}.png`) }));
  fs.writeFileSync(path.join(workDir, "manifest.json"), JSON.stringify({ size: SIZE, items, copies }));
  console.log(`${items.length} icônes rendues en ${Math.ceil(items.length / PER_GRID)} grilles, ${copies.length} copiées.`);

  const sheetPage = await browser.newPage({ viewport: { width: SHEET_COLS * 112 + 48, height: 100 }, deviceScaleFactor: 1 });
  const sheets = await renderSheets(sheetPage, entries, outDir);
  console.log(`${sheets} planches d'aperçu.`);
  await browser.close();

  fs.writeFileSync(path.join(outDir, "LISEZ-MOI.md"), readme(entries));
  fs.mkdirSync(path.join(outDir, "LICENCES"), { recursive: true });
  fs.copyFileSync(path.join(lucideDir, "..", "LICENSE"), path.join(outDir, "LICENCES", "lucide.txt"));
  fs.copyFileSync(path.join(tablerDir, "LICENSE"), path.join(outDir, "LICENCES", "tabler.txt"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
