// blacklist-bot/apercu/outils/generer.js
// Génère les photos du bot :
//   1. copie le bot (blacklist-bot/source, ou --bot <dossier>) dans un
//      dossier de travail temporaire ;
//   2. joue chaque scénario (outils/scenarios.js) avec le simulateur ;
//   3. avec --comparer <dossier d'un autre bot> : joue aussi chaque scénario
//      sur cet autre bot et compare tout ce qu'ils font (données, bans,
//      events, boutons, pings, logs). Pratique pour vérifier qu'une
//      modification ne change que ce qu'elle doit changer ;
//   4. écrit apercu/apercu.html, et une photo PNG par commande (tous ses
//      cas) dans apercu/photos/ (sauf avec --sans-images).
//
// Usage : node generer.js [--sans-images] [--bot <dossier>] [--comparer <dossier>]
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
const WORK = process.env.APERCU_TMP || path.join(os.tmpdir(), "apercu-blacklist-bot");

function option(name) {
  const i = process.argv.indexOf(name);
  if (i === -1) return null;
  const value = process.argv[i + 1];
  if (!value || value.startsWith("--")) throw new Error(`${name} attend un dossier.`);
  return path.resolve(value);
}

// Copie de travail d'un bot, sans node_modules, .env ni sauvegardes : le
// simulateur y écrit ses propres données.
function copyBot(from, dest) {
  if (!fs.existsSync(path.join(from, "src", "commands"))) {
    throw new Error(`${from} ne ressemble pas au bot (src/commands/ introuvable).`);
  }
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(from, dest, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(from, src);
      return !/(^|[\\/])(node_modules|\.env)$/.test(rel) && !rel.startsWith(path.join("src", "data", "backups"));
    },
  });
  return dest;
}

async function main() {
  const withImages = !process.argv.includes("--sans-images");
  const botSource = option("--bot") || path.join(APERCU, "..", "source");
  const reference = option("--comparer");

  installClock();
  const botDir = copyBot(botSource, path.join(WORK, "bot"));
  const refDir = reference ? copyBot(reference, path.join(WORK, "comparaison")) : null;

  const results = [];
  for (const scenario of SCENARIOS) {
    const run = await runScenario({ botDir, fixture, scenario });

    let original = null;
    let diffs = null;
    if (refDir) {
      try {
        original = await runScenario({ botDir: refDir, fixture, scenario });
        diffs = compareEffects(original.effects, run.effects);
      } catch (err) {
        // Ex : un bouton ou un menu qui n'existe pas dans l'autre version.
        diffs = [`impossible à jouer sur la version comparée (${err.message})`];
      }
    }

    results.push({ scenario, run, original, diffs });

    const status = diffs === null ? "ok" : diffs.length ? `DIFFÉRENT : ${diffs.join(", ")}` : "identique";
    const warn = [...run.effects.errors, ...run.effects.warnings];
    console.log(`${scenario.id.padEnd(24)} ${status}${warn.length ? `  ⚠ ${warn.join(" | ")}` : ""}`);
  }

  fs.mkdirSync(WORK, { recursive: true });
  fs.writeFileSync(
    path.join(WORK, "resultats.json"),
    JSON.stringify(results.map((r) => ({ ...r, scenario: { ...r.scenario, setup: undefined, data: undefined } })), null, 2)
  );

  if (refDir) {
    const same = results.filter((r) => r.diffs.length === 0).length;
    console.log(`\nFonctionnement identique à ${reference} : ${same}/${results.length} scénarios.`);
  }

  const { render } = require("./rendu");
  const emojiDir = path.join(botDir, "assets", "emojis");
  await render({ results, apercuDir: APERCU, workDir: WORK, withImages, emojiDir });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
