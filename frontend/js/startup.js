const launcher = document.getElementById("launcher");
const settingsPanel = document.getElementById("launcher-settings");
const qualityInput = document.getElementById("setting-quality");
const sensitivityInput = document.getElementById("setting-sensitivity");
const invertInput = document.getElementById("setting-invert");
const DEFAULTS = { quality: "medium", sensitivity: 6, invertY: false };
let settings = { ...DEFAULTS };

try {
  const saved = JSON.parse(localStorage.getItem("prontoEstoqueSettings") || "null");
  if (saved && typeof saved === "object") settings = { ...DEFAULTS, ...saved };
} catch { settings = { ...DEFAULTS }; }

function fillSettings() {
  qualityInput.value = settings.quality;
  sensitivityInput.value = String(settings.sensitivity);
  invertInput.checked = Boolean(settings.invertY);
}
function saveSettings() {
  settings = {
    quality: qualityInput.value,
    sensitivity: Number(sensitivityInput.value),
    invertY: invertInput.checked,
  };
  localStorage.setItem("prontoEstoqueSettings", JSON.stringify(settings));
  window.dispatchEvent(new CustomEvent("pronto:settings", { detail: settings }));
  settingsPanel.classList.add("hidden");
}
fillSettings();
window.dispatchEvent(new CustomEvent("pronto:settings", { detail: settings }));

document.getElementById("launcher-settings-open").addEventListener("click", () => {
  fillSettings();
  settingsPanel.classList.remove("hidden");
});
document.getElementById("launcher-settings-close").addEventListener("click", () => settingsPanel.classList.add("hidden"));
document.getElementById("settings-save").addEventListener("click", saveSettings);
document.getElementById("settings-defaults").addEventListener("click", () => {
  settings = { ...DEFAULTS };
  fillSettings();
});
document.getElementById("launcher-start").addEventListener("click", () => {
  launcher.classList.add("launcher-leaving");
  window.dispatchEvent(new CustomEvent("pronto:game-start"));
  window.setTimeout(() => launcher.remove(), 420);
});
