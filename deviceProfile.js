const ua = () => navigator.userAgent || "";

export const PRESETS = {
  ultra: { label: "Ultra", pixelRatio: 2, shadow: 2048, particles: 1.35, foliage: 1.25, distance: 1.3 },
  high: { label: "Alto", pixelRatio: 1.6, shadow: 2048, particles: 1.1, foliage: 1.1, distance: 1.15 },
  medium: { label: "Medio", pixelRatio: 1.35, shadow: 1536, particles: 0.85, foliage: 0.9, distance: 1 },
  save: { label: "Ahorro", pixelRatio: 1.05, shadow: 1024, particles: 0.55, foliage: 0.62, distance: 0.8 },
};

export function detectDeviceProfile() {
  const agent = ua();
  const touch = navigator.maxTouchPoints > 0 || "ontouchstart" in window;
  const ios = /iPad|iPhone|iPod/.test(agent) || (navigator.platform === "MacIntel" && touch);
  const mac = /Macintosh|Mac OS X/.test(agent) && !ios;
  const android = /Android/.test(agent);
  const chrome = /Chrome|CriOS/.test(agent) && !/Edg|OPR/.test(agent);
  const safari = /Safari/.test(agent) && !chrome && !/Android/.test(agent);
  const firefox = /Firefox/.test(agent);
  let renderer = "desconocida";
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    const ext = gl?.getExtension("WEBGL_debug_renderer_info");
    renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "oculta";
  } catch {}
  const platform = ios ? "mobile-ios" : android ? "mobile-android" : mac ? "desktop-mac" : "desktop-pc";
  const browser = chrome ? "chrome" : safari ? "safari" : firefox ? "firefox" : "other";
  const dedicated = /NVIDIA|AMD|Radeon|GeForce|RTX|Quadro|Arc/i.test(renderer);
  const mobile = ios || android;
  const cores = navigator.hardwareConcurrency || 4;
  const viewport = Math.max(innerWidth || 0, innerHeight || 0);
  const suggested = mobile ? "save" : platform === "desktop-pc" && dedicated && cores >= 8 && viewport >= 1200 ? "ultra" : mac ? "high" : "medium";
  return { platform, browser, renderer, cores, viewport, dpr: devicePixelRatio || 1, touch, mobile, dedicated, suggested };
}

export const deviceProfile = detectDeviceProfile();
export const profileLabel = () => `${deviceProfile.browser === "safari" ? "Safari" : deviceProfile.browser === "chrome" ? "Chrome" : deviceProfile.browser} · ${deviceProfile.platform === "desktop-mac" ? "macOS" : deviceProfile.platform === "mobile-ios" ? "iOS" : deviceProfile.platform === "mobile-android" ? "Android" : "PC"}`;
export function presetFor(value) {
  const normalized = value === "low" ? "save" : value;
  return normalized === "auto" ? PRESETS[deviceProfile.suggested] : PRESETS[normalized] || PRESETS.medium;
}
