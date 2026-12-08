// blacklist-bot/apercu/outils/emojis.js
// Définition + génération des emojis du bot (style « Looks » : icône au
// trait blanc, fond transparent). Les tracés viennent de Lucide (licence ISC,
// https://lucide.dev), assemblés ici ; les 5 commandes « clear » reçoivent
// le même badge ✕ en bas à droite, sur l'icône de la liste qu'elles vident.
//
// Usage : node emojis.js <dossier lucide-static/icons> <dossier de sortie>
//   -> <sortie>/<nom>.png (128×128, à importer dans Discord) + <sortie>/svg/<nom>.svg

const fs = require("fs");
const path = require("path");

// nom de l'emoji (= nom à donner dans Discord) -> icône(s) + rôle
const EMOJIS = [
  // --- Commandes ---
  { name: "help", icon: "circle-help", label: "&help", group: "Commandes" },
  { name: "bl", icon: "ban", label: "&bl", group: "Commandes" },
  { name: "blsys", icon: "shield-ban", label: "&blsys", group: "Commandes" },
  { name: "unbl", icon: "undo-2", label: "&unbl", group: "Commandes" },
  { name: "blinfo", icon: "id-card", label: "&blinfo", group: "Commandes" },
  { name: "info", icon: "history", label: "&info", group: "Commandes" },
  { name: "mybl", icon: "book-user", label: "&mybl", group: "Commandes" },
  { name: "blstats", icon: "chart-column", label: "&blstats", group: "Commandes" },
  { name: "stopbl", icon: "octagon-pause", label: "&stopbl", group: "Commandes" },
  { name: "clearblacklist", icon: "ban", badge: true, label: "&clearblacklist", group: "Commandes" },
  { name: "clearinfo", icon: "history", badge: true, label: "&clearinfo", group: "Commandes" },
  { name: "wl", icon: "user-check", label: "&wl", group: "Commandes" },
  { name: "clearwl", icon: "user", badge: true, label: "&clearwl", group: "Commandes" },
  { name: "owner", icon: "crown", label: "&owner", group: "Commandes" },
  { name: "clearowner", icon: "crown", badge: true, label: "&clearowner", group: "Commandes" },
  { name: "sys", icon: "shield-user", label: "&sys", group: "Commandes" },
  { name: "clearsys", icon: "shield-user", badge: true, label: "&clearsys", group: "Commandes" },
  { name: "change", icon: "sliders-horizontal", label: "&change", group: "Commandes" },
  { name: "permreset", icon: "rotate-ccw", label: "&permreset", group: "Commandes" },
  { name: "setperm", icon: "key-round", label: "&setperm", group: "Commandes" },
  { name: "helpimage", icon: "image", label: "&helpimage", group: "Commandes" },
  // --- Interface (boutons, erreurs, recherche, menu) ---
  { name: "ui_prev", icon: "chevron-left", label: "Page précédente", group: "Interface" },
  { name: "ui_next", icon: "chevron-right", label: "Page suivante", group: "Interface" },
  { name: "ui_check", icon: "check", label: "Confirmer", group: "Interface" },
  { name: "ui_cross", icon: "x", label: "Annuler", group: "Interface" },
  { name: "ui_error", icon: "circle-alert", label: "Erreur / refus", group: "Interface" },
  { name: "ui_search", icon: "search", label: "Recherche (&bl search)", group: "Interface" },
  { name: "ui_home", icon: "house", label: "Accueil (menu du help)", group: "Interface" },
];

const COLOR = "#FFFFFF";
const SIZE = 128;
// Marge autour de la grille Lucide 24×24 et épaisseur du trait, réglées sur
// les icônes de Looks (icône ≈ 76 % de l'image, trait un peu plus épais
// que Lucide par défaut).
const PAD = 2.5;
const STROKE = 2.25;
const VIEW = `${-PAD} ${-PAD} ${24 + 2 * PAD} ${24 + 2 * PAD}`;

// Corps d'une icône Lucide (sans la balise <svg> ni le commentaire de licence)
function iconBody(iconsDir, icon) {
  const raw = fs.readFileSync(path.join(iconsDir, `${icon}.svg`), "utf8");
  const inner = raw.replace(/<!--[\s\S]*?-->/g, "").replace(/^[\s\S]*?<svg[\s\S]*?>/, "").replace(/<\/svg>\s*$/, "");
  return inner.trim().replace(/\s*\n\s*/g, "");
}

// SVG final : trait blanc, grille Lucide 24×24 (+ marge) agrandie à 128 px. Avec badge : la
// zone en bas à droite est évidée (masque) puis un ✕ y est dessiné, comme
// les icônes « -x » de Lucide (calendar-x-2 : m17 16 5 5 / m17 21 5-5).
function buildSvg(iconsDir, def) {
  const body = iconBody(iconsDir, def.icon);
  const attrs = `xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="${VIEW}" fill="none" stroke="${COLOR}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round"`;
  if (!def.badge) return `<svg ${attrs}>${body}</svg>`;
  return (
    `<svg ${attrs}>` +
    `<defs><mask id="cut" maskUnits="userSpaceOnUse" x="${-PAD}" y="${-PAD}" width="${24 + 2 * PAD}" height="${24 + 2 * PAD}">` +
    `<rect x="${-PAD}" y="${-PAD}" width="${24 + 2 * PAD}" height="${24 + 2 * PAD}" fill="#fff" stroke="none"/>` +
    `<circle cx="19.5" cy="18.5" r="6.2" fill="#000" stroke="none"/></mask></defs>` +
    `<g mask="url(#cut)">${body}</g>` +
    `<path d="m17 16 5 5"/><path d="m17 21 5-5"/>` +
    `</svg>`
  );
}

async function generate(iconsDir, outDir) {
  const { chromium } = require("playwright");
  fs.mkdirSync(path.join(outDir, "svg"), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
  for (const def of EMOJIS) {
    const svg = buildSvg(iconsDir, def);
    fs.writeFileSync(path.join(outDir, "svg", `${def.name}.svg`), svg + "\n");
    await page.setContent(
      `<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`
    );
    await page.screenshot({
      path: path.join(outDir, `${def.name}.png`),
      omitBackground: true,
      clip: { x: 0, y: 0, width: SIZE, height: SIZE },
    });
  }
  await browser.close();
  console.log(`${EMOJIS.length} emojis générés dans ${outDir}`);
}

module.exports = { EMOJIS, buildSvg, iconBody, STYLE: { COLOR, SIZE, PAD, STROKE, VIEW } };

if (require.main === module) {
  const [iconsDir, outDir] = process.argv.slice(2);
  if (!iconsDir || !outDir) {
    console.error("Usage : node emojis.js <lucide-static/icons> <dossier de sortie>");
    process.exit(1);
  }
  generate(iconsDir, outDir).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
