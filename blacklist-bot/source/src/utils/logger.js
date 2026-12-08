// src/utils/logger.js
// Petit logger console avec couleurs, utilisé partout dans le bot

const colors = {
  reset: "\x1b[0m",
  info: "\x1b[36m",   // cyan
  success: "\x1b[32m",// vert
  warn: "\x1b[33m",   // jaune
  error: "\x1b[31m",  // rouge
  event: "\x1b[35m",  // magenta
};

function timestamp() {
  return new Date().toLocaleTimeString("fr-FR");
}

function log(type, label, message) {
  const color = colors[type] || colors.info;
  console.log(`${color}[${timestamp()}] [${label}]${colors.reset} ${message}`);
}

module.exports = {
  info: (msg, label = "INFO") => log("info", label, msg),
  success: (msg, label = "SUCCESS") => log("success", label, msg),
  warn: (msg, label = "WARN") => log("warn", label, msg),
  error: (msg, label = "ERROR") => log("error", label, msg),
  event: (msg, label = "EVENT") => log("event", label, msg),
};