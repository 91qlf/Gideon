// src/utils/duration.js
// Parse une durée humaine (ex: "1h", "30m", "1h30m", "2d", "45s") en
// millisecondes. Supporte la combinaison de plusieurs unités dans une même
// chaîne. Retourne null si la chaîne ne contient aucune durée valide.

const UNIT_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
};

function parseDuration(input) {
  if (!input || typeof input !== "string") return null;

  const regex = /(\d+)\s*(w|d|h|m|s)/gi;
  let match;
  let totalMs = 0;
  let matched = false;

  while ((match = regex.exec(input)) !== null) {
    matched = true;
    const amount = parseInt(match[1], 10);
    const unit = match[2].toLowerCase();
    totalMs += amount * UNIT_MS[unit];
  }

  if (!matched || totalMs <= 0) return null;
  return totalMs;
}

module.exports = { parseDuration };