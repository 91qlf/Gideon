// src/utils/rateLimiter.js
// Limiteur de débit générique par clé (sliding window), utilisé pour
// limiter le nombre de &bl par heure. Stocké en mémoire uniquement : le
// compteur repart à zéro si le bot redémarre, ce qui est acceptable pour
// une fenêtre d'une heure.

const buckets = new Map(); // key -> timestamps[] (ms)

// Retire les timestamps sortis de la fenêtre glissante.
function prune(timestamps, windowMs) {
  const cutoff = Date.now() - windowMs;
  return timestamps.filter((ts) => ts > cutoff);
}

/**
 * Vérifie si `key` peut effectuer une action, sans la comptabiliser.
 * @param {string} key
 * @param {number} max Nombre d'actions autorisées dans la fenêtre.
 * @param {number} windowMs Durée de la fenêtre glissante, en ms.
 * @returns {{ allowed: boolean, remaining: number, resetAt: number|null }}
 */
function check(key, max, windowMs) {
  const timestamps = prune(buckets.get(key) || [], windowMs);
  buckets.set(key, timestamps);

  const allowed = timestamps.length < max;
  const remaining = Math.max(0, max - timestamps.length);
  // Moment où le plus ancien "coup" sortira de la fenêtre, libérant un slot.
  const resetAt = timestamps.length > 0 ? timestamps[0] + windowMs : null;

  return { allowed, remaining, resetAt };
}

/**
 * Comptabilise une action pour `key` (à appeler seulement quand l'action a
 * réellement eu lieu, ex : après un ajout réussi à la Blacklist).
 */
function record(key, windowMs) {
  const timestamps = prune(buckets.get(key) || [], windowMs);
  timestamps.push(Date.now());
  buckets.set(key, timestamps);
}

module.exports = { check, record };