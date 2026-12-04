// src/index.ts
var b4Themes = ["graphite", "porcelain"];
var b4Densities = ["compact", "comfortable", "spacious"];
var b4RadiusModes = ["tight", "default", "round"];
var b4ContrastModes = ["default", "high"];
var b4MotionModes = ["system", "full", "reduced"];
var b4DefaultThemeSettings = {
  theme: "graphite",
  density: "comfortable",
  radius: "default",
  contrast: "default",
  motion: "system"
};
function applyB4ThemeSettings(element, settings) {
  element.setAttribute("data-b4-theme", settings.theme);
  element.setAttribute("data-b4-density", settings.density);
  element.setAttribute("data-b4-contrast", settings.contrast);
  if (settings.radius === "default") {
    element.removeAttribute("data-b4-radius");
  } else {
    element.setAttribute("data-b4-radius", settings.radius);
  }
  if (settings.motion === "system") {
    element.removeAttribute("data-b4-motion");
  } else {
    element.setAttribute("data-b4-motion", settings.motion);
  }
}
export {
  applyB4ThemeSettings,
  b4ContrastModes,
  b4DefaultThemeSettings,
  b4Densities,
  b4MotionModes,
  b4RadiusModes,
  b4Themes
};
