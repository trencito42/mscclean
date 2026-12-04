/**
 * @b4/tokens — typed accessors for the B4 token contract.
 * The CSS files in this package are the source of truth; these exports exist
 * so component code and the Studio theme configurator never hardcode a
 * variable name string more than once.
 */
declare const b4Themes: readonly ["graphite", "porcelain"];
type B4Theme = (typeof b4Themes)[number];
declare const b4Densities: readonly ["compact", "comfortable", "spacious"];
type B4Density = (typeof b4Densities)[number];
declare const b4RadiusModes: readonly ["tight", "default", "round"];
type B4RadiusMode = (typeof b4RadiusModes)[number];
declare const b4ContrastModes: readonly ["default", "high"];
type B4ContrastMode = (typeof b4ContrastModes)[number];
declare const b4MotionModes: readonly ["system", "full", "reduced"];
type B4MotionMode = (typeof b4MotionModes)[number];
interface B4ThemeSettings {
    theme: B4Theme;
    density: B4Density;
    radius: B4RadiusMode;
    contrast: B4ContrastMode;
    motion: B4MotionMode;
}
declare const b4DefaultThemeSettings: B4ThemeSettings;
/**
 * Applies theme settings to a root element via `data-b4-*` attributes —
 * the same attributes the CSS in this package selects on. `radius: "default"`
 * and `motion: "system"` are represented by the *absence* of the attribute,
 * matching the CSS default rules in base.css.
 */
declare function applyB4ThemeSettings(element: HTMLElement, settings: B4ThemeSettings): void;

export { applyB4ThemeSettings, b4ContrastModes, b4DefaultThemeSettings, b4Densities, b4MotionModes, b4RadiusModes, b4Themes };
export type { B4ContrastMode, B4Density, B4MotionMode, B4RadiusMode, B4Theme, B4ThemeSettings };
