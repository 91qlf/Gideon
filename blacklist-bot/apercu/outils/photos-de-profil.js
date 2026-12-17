// blacklist-bot/apercu/outils/photos-de-profil.js
// Photos de profil dans le style du bot Blacklist : une icône tracée comme
// les emojis du bot (Lucide, trait blanc, même épaisseur) au milieu d'un fond
// gris neutre. Le fond #232329 est le gris des barres de citation du bot
// (#383840), assombri : il ressort sur le thème noir de Discord comme sur le
// thème sombre classique (#313338), où le gris des barres disparaîtrait.
//
// Usage : node photos-de-profil.js <lucide-static/icons> <dossier de sortie>
//   -> <sortie>/<nom>.png : 1024×1024, carré (Discord le coupe en rond)
//      <sortie>/apercu.png : les photos en rond, sur le thème noir et le thème sombre

const fs = require("fs");
const path = require("path");
const { iconBody, STYLE } = require("./emojis");

const PHOTOS = [
  { name: "gestion", icon: "shield", label: "Gestion" },
  { name: "tools", icon: "wrench", label: "Tools" },
  { name: "public", icon: "user", label: "Public" },
];

const FOND = "#232329";
const TAILLE = 1024;
// Côté de la grille Lucide 24×24, en part de l'image : une fois la photo
// coupée en rond, l'icône prend environ 40 % du diamètre.
const ICONE = 0.5;

function buildSvg(iconsDir, icon) {
  const side = TAILLE * ICONE;
  const offset = (TAILLE - side) / 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TAILLE}" height="${TAILLE}" viewBox="0 0 ${TAILLE} ${TAILLE}">` +
    `<rect width="${TAILLE}" height="${TAILLE}" fill="${FOND}"/>` +
    `<svg x="${offset}" y="${offset}" width="${side}" height="${side}" viewBox="0 0 24 24" fill="none" ` +
    `stroke="${STYLE.COLOR}" stroke-width="${STYLE.STROKE}" stroke-linecap="round" stroke-linejoin="round">` +
    `${iconBody(iconsDir, icon)}</svg></svg>`
  );
}

// Les photos en rond, comme Discord les affiche : en grand (profil) et à la
// taille du chat, sur le thème noir puis sur le thème sombre classique.
function apercuHtml(outDir) {
  const src = (p) => `data:image/png;base64,${fs.readFileSync(path.join(outDir, `${p.name}.png`)).toString("base64")}`;
  const rond = (p, d) => `<img src="${src(p)}" width="${d}" height="${d}" style="border-radius:50%;display:block">`;
  const theme = (fond, nom) =>
    `<div style="background:${fond};padding:22px 32px 26px">` +
    `<div style="color:#9a9ba0;font:600 13px sans-serif;margin-bottom:16px">${nom}</div>` +
    `<div style="display:flex;align-items:flex-end;gap:36px">` +
    PHOTOS.map(
      (p) =>
        `<div style="display:flex;flex-direction:column;align-items:center;gap:10px">${rond(p, 128)}` +
        `<span style="color:#d4d5d9;font:600 15px sans-serif">${p.label}</span></div>`
    ).join("") +
    `<div style="display:flex;gap:14px;margin:0 0 33px 24px">${PHOTOS.map((p) => rond(p, 40)).join("")}</div>` +
    `</div></div>`;
  return `<!doctype html><html><body style="margin:0;display:inline-block">${theme("#000000", "Thème noir")}${theme("#313338", "Thème sombre")}</body></html>`;
}

async function generate(iconsDir, outDir) {
  const { chromium } = require("playwright");
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: TAILLE, height: TAILLE }, deviceScaleFactor: 1 });
  for (const p of PHOTOS) {
    await page.setContent(`<!doctype html><html><body style="margin:0">${buildSvg(iconsDir, p.icon)}</body></html>`);
    await page.screenshot({ path: path.join(outDir, `${p.name}.png`), clip: { x: 0, y: 0, width: TAILLE, height: TAILLE } });
  }
  const apercu = await browser.newPage({ viewport: { width: 400, height: 100 }, deviceScaleFactor: 2 });
  await apercu.setContent(apercuHtml(outDir));
  await apercu.locator("body").screenshot({ path: path.join(outDir, "apercu.png") });
  await browser.close();
  console.log(`${PHOTOS.length} photos de profil générées dans ${outDir}`);
}

module.exports = { PHOTOS, FOND, buildSvg };

if (require.main === module) {
  const [iconsDir, outDir] = process.argv.slice(2);
  if (!iconsDir || !outDir) {
    console.error("Usage : node photos-de-profil.js <lucide-static/icons> <dossier de sortie>");
    process.exit(1);
  }
  generate(iconsDir, outDir).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
