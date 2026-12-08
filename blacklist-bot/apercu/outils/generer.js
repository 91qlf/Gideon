// blacklist-bot/apercu/outils/generer.js
// Génère tout l'aperçu :
//   1. prépare 3 copies du bot dans un dossier de travail temporaire :
//        - « origine »   : blacklist-bot/source tel quel ;
//        - « nouveau »   : source + apercu/proposition (nouveau style) ;
//        - « variante »  : nouveau + apercu/variantes (help menu, clearwl) ;
//   2. joue chaque scénario (outils/scenarios.js) avec le simulateur ;
//   3. vérifie que « nouveau » FAIT exactement la même chose que
//      « origine » (données, bans, events, boutons, pings, logs) ;
//   4. écrit apercu/apercu.html, et une photo PNG par commande (tous ses
//      cas) dans apercu/photos/ (si --sans-images n'est pas passé).
//
// Usage : node generer.js [--sans-images]
// Dépendances : discord.js (même version que le bot) et playwright, via
// NODE_PATH ou un node_modules accessible.

"use strict";

process.env.TZ = "Europe/Paris";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { installClock, runScenario, compareEffects } = require("./simulateur");
const { fixture, SCENARIOS } = require("./scenarios");

const APERCU = path.join(__dirname, "..");
const BOT_SOURCE = path.join(APERCU, "..", "source");
const WORK = process.env.APERCU_TMP || path.join(os.tmpdir(), "apercu-blacklist-bot");

function copyBot(dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(BOT_SOURCE, dest, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(BOT_SOURCE, src);
      return !/(^|[\\/])(node_modules|\.env)$/.test(rel) && !rel.startsWith(path.join("src", "data", "backups"));
    },
  });
}

function prepareBuilds() {
  const builds = {
    origine: path.join(WORK, "origine"),
    nouveau: path.join(WORK, "nouveau"),
    variante: path.join(WORK, "variante"),
  };

  copyBot(builds.origine);

  copyBot(builds.nouveau);
  fs.cpSync(path.join(APERCU, "proposition", "src"), path.join(builds.nouveau, "src"), { recursive: true });
  const emojiDir = path.join(builds.nouveau, "assets", "emojis");
  fs.mkdirSync(emojiDir, { recursive: true });
  for (const f of fs.readdirSync(path.join(APERCU, "emojis"))) {
    if (f.endsWith(".png")) fs.copyFileSync(path.join(APERCU, "emojis", f), path.join(emojiDir, f));
  }

  fs.rmSync(builds.variante, { recursive: true, force: true });
  fs.cpSync(builds.nouveau, builds.variante, { recursive: true });
  fs.copyFileSync(path.join(APERCU, "variantes", "help-menu.js"), path.join(builds.variante, "src", "commands", "help.js"));
  fs.copyFileSync(path.join(APERCU, "variantes", "clearwl.js"), path.join(builds.variante, "src", "commands", "clearwl.js"));

  return builds;
}

async function main() {
  const withImages = !process.argv.includes("--sans-images");
  installClock();
  const builds = prepareBuilds();

  const results = [];
  for (const scenario of SCENARIOS) {
    const buildName = scenario.build || "nouveau";
    const run = await runScenario({ botDir: builds[buildName], fixture, scenario });

    let original = null;
    let diffs = null;
    if (buildName === "nouveau") {
      original = await runScenario({ botDir: builds.origine, fixture, scenario });
      diffs = compareEffects(original.effects, run.effects);
    }

    results.push({ scenario, build: buildName, run, original, diffs });

    const status = diffs === null ? "variante" : diffs.length ? `DIFFÉRENT : ${diffs.join(", ")}` : "identique";
    const warn = [...run.effects.errors, ...run.effects.warnings];
    console.log(`${scenario.id.padEnd(24)} ${status}${warn.length ? `  ⚠ ${warn.join(" | ")}` : ""}`);
  }

  fs.mkdirSync(WORK, { recursive: true });
  fs.writeFileSync(
    path.join(WORK, "resultats.json"),
    JSON.stringify(results.map((r) => ({ ...r, scenario: { ...r.scenario, setup: undefined, data: undefined } })), null, 2)
  );

  const compared = results.filter((r) => r.diffs !== null);
  const same = compared.filter((r) => r.diffs.length === 0).length;
  console.log(`\nFonctionnement identique à l'original : ${same}/${compared.length} scénarios.`);

  const { render } = require("./rendu");
  await render({ results, apercuDir: APERCU, workDir: WORK, withImages });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
