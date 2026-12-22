// Source-derived demo colors with explicit popup/control contrast adjustments.
// Sources: Rachana application-theme.ts/interface-theme.css and Shravanam theme.css.
// Applications keep their palette functions, settings and system-mode ownership.
type RachanaPalette = { background: string; panels: string; text: string; accent: string };
function rachanaColors(colors: RachanaPalette, light: boolean): Record<string, string> {
  const mix = (base: string, other: string, percent: number) => `color-mix(in srgb, ${base}, ${other} ${percent}%)`;
  return {
    "--theme-background": colors.background, "--theme-panels": colors.panels, "--theme-text": colors.text, "--theme-accent": colors.accent,
    "--ui-surface": colors.background, "--ui-shell-surface": colors.panels,
    "--ui-text": colors.text, "--ui-text-bright": colors.text, "--ui-control-text": colors.text, "--ui-menu-text": colors.text,
    "--ui-text-muted": mix(colors.background, colors.text, 75),
    "--ui-control-surface": mix(colors.background, colors.text, light ? 9 : 7),
    "--ui-menu-surface": "var(--ui-control-surface)",
    "--ui-control-hover": mix(colors.background, colors.text, light ? 16 : 15),
    "--ui-field-surface": light ? mix(colors.background, colors.text, 12) : `color-mix(in srgb, ${colors.panels} 80%, black)`,
    "--ui-accent-fill": colors.accent, "--ui-on-accent": "#ffffff",
    "--ui-accent-fill-hover": mix(colors.accent, light ? colors.text : "white", light ? 12 : 16),
    "--ui-accent": mix(colors.accent, colors.text, 28),
    "--ui-segment-surface": light ? "#ffffff" : mix(colors.background, colors.text, 20),
    "--ui-segment-group-surface": mix(colors.panels, colors.text, light ? 19 : 27),
    "--ui-segment-hover": mix(colors.background, colors.text, light ? 22 : 28),
    "--ui-table-selected-surface": "var(--ui-accent-fill)", "--ui-table-selected-text": "var(--ui-on-accent)",
    ...(light ? { "--ui-hover-glow": "none", "--ui-active-glow": "none", "--ui-control-icon-glow": "none" } : {}),
  };
}
export const rachanaPalettes: Record<string, Record<string, string>> = {
  original: rachanaColors({ background: "#20222a", panels: "#171920", text: "#d8dbe3", accent: "#4e7aff" }, false),
  // Light uses the macOS 15 light colors, the same source as the KoMandir light palette.
  light: rachanaColors({ background: "#ececec", panels: "#f6f6f6", text: "#262626", accent: "#007aff" }, true),
  shravanam: {
    "--ui-surface": "#000000", "--ui-shell-surface": "#000000", "--ui-subtle-surface": "#242321",
    "--ui-text": "#e6e1d8", "--ui-text-bright": "#fff6e6", "--ui-text-muted": "#aaa69d",
    "--ui-control-text": "var(--ui-text)", "--ui-menu-text": "var(--ui-text)",
    "--ui-control-surface": "#2b2926", "--ui-control-hover": "#393240", "--ui-field-surface": "var(--ui-control-surface)",
    "--ui-menu-surface": "var(--ui-subtle-surface)", "--ui-accent": "#c4abe8", "--ui-accent-fill": "#8461af", "--ui-on-accent": "#160f20",
    "--ui-accent-fill-hover": "color-mix(in srgb, var(--ui-accent-fill), var(--ui-text) 12%)",
    "--ui-segment-surface": "color-mix(in srgb, var(--ui-control-surface), var(--ui-text) 10%)", "--ui-segment-hover": "var(--ui-control-hover)",
    "--ui-segment-active-hover": "var(--ui-accent-fill-hover)", "--ui-glow-strength": "0",
  },
};

// Opaque sRGB approximations of macOS 15 with the blue accent, for theme experiments only.
// Native semantic colors also depend on materials, wallpaper and accessibility settings.
// Role reference: https://developer.apple.com/design/human-interface-guidelines/color#macOS
export const komandirMacos15Palettes: Record<"dark" | "light", Record<string, string>> = {
  dark: {
    "--theme-workbench-background": "#323232", "--theme-workbench-surface": "#3b3b3b",
    "--theme-workbench-raised": "#535353", "--theme-workbench-hover": "#636363",
    "--theme-workbench-foreground": "#e5e5e5", "--theme-workbench-muted": "#a3a3a3",
    "--theme-workbench-input": "#1e1e1e", "--theme-workbench-border": "#555555",
    "--theme-workbench-accent": "#0a84ff", "--karatala-color-on-accent": "#ffffff",
    "--karatala-color-popup-field": "#1e1e1e",
    "--theme-list-selection-background": "#0058d0", "--theme-list-selection-foreground": "#ffffff",
    "--delete": "#ff453a",
  },
  light: {
    "--theme-workbench-background": "#ececec", "--theme-workbench-surface": "#f6f6f6",
    "--theme-workbench-raised": "#ffffff", "--theme-workbench-hover": "#f0f0f0",
    "--theme-workbench-foreground": "#262626", "--theme-workbench-muted": "#737373",
    "--theme-workbench-input": "#ffffff", "--theme-workbench-border": "#c7c7c7",
    "--theme-workbench-accent": "#007aff", "--karatala-color-on-accent": "#ffffff",
    "--karatala-color-popup-field": "#ffffff",
    "--theme-list-selection-background": "#0063e1", "--theme-list-selection-foreground": "#ffffff",
    "--delete": "#ff3b30",
  },
};

export function themePalette(node: HTMLElement, value: { variant: "rachana" | "komandir"; colors: Record<string, string>; mode: "dark" | "light"; roles?: boolean }) {
  const root = node.ownerDocument.documentElement;
  const previousTheme = root.getAttribute("data-karatala-theme");
  const previousMode = root.getAttribute("data-theme-preview-mode");
  const previousButtons = root.getAttribute("data-karatala-buttons");
  // roles: the colors are the shared app-theme roles; the root gets data-karatala-roles and data-ui-theme as in the applications, so the Rachana tokens take their values from the roles.
  const previousRoles = root.getAttribute("data-karatala-roles"), previousUiTheme = root.getAttribute("data-ui-theme");
  function restoreAttribute(name: string, original: string | null) { if (original === null) root.removeAttribute(name); else root.setAttribute(name, original); }
  const previous = new Map<string, { value: string; priority: string }>();
  function remember(property: string) { if (!previous.has(property)) previous.set(property, { value: root.style.getPropertyValue(property), priority: root.style.getPropertyPriority(property) }); }
  function restore() { for (const [property, original] of previous) { if (original.value) root.style.setProperty(property, original.value, original.priority); else root.style.removeProperty(property); } }
  function update(next: typeof value) {
    restore();
    root.setAttribute("data-karatala-theme", next.variant);
    root.setAttribute("data-theme-preview-mode", next.mode);
    root.setAttribute("data-karatala-buttons", "");
    if (next.roles) { root.setAttribute("data-karatala-roles", ""); root.setAttribute("data-ui-theme", next.mode); } else { restoreAttribute("data-karatala-roles", previousRoles); restoreAttribute("data-ui-theme", previousUiTheme); }
    remember("color-scheme");
    root.style.setProperty("color-scheme", next.mode);
    for (const [property, color] of Object.entries(next.colors)) { remember(property); root.style.setProperty(property, color); }
  }
  update(value);
  return { update, destroy() { restore(); restoreAttribute("data-karatala-roles", previousRoles); restoreAttribute("data-ui-theme", previousUiTheme); if (previousTheme === null) root.removeAttribute("data-karatala-theme"); else root.setAttribute("data-karatala-theme", previousTheme); if (previousButtons === null) root.removeAttribute("data-karatala-buttons"); else root.setAttribute("data-karatala-buttons", previousButtons); if (previousMode === null) root.removeAttribute("data-theme-preview-mode"); else root.setAttribute("data-theme-preview-mode", previousMode); } };
}
