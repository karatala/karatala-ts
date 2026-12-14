import savedPresets from "@karatala/ui-theme/presets.json";

export const colorRoles = [{ key: "accent", label: "Accent" }, { key: "disabled", label: "Disabled" }, { key: "input", label: "Input" }, { key: "popup", label: "Popup" }, { key: "panel", label: "Panel" }, { key: "button", label: "Button" }] as const;
export const colorParts = ["text", "background"] as const;
export const radiusRoles = ["control", "field", "popup", "menu", "option", "mark"] as const;
// Each editor color sets the common roles directly; the first role is read back for the editor swatch.
export const roleProperties: Record<string, string[]> = {
  "accent-text": ["--karatala-color-on-accent", "--karatala-button-on-accent"],
  "accent-background": ["--karatala-color-accent", "--karatala-button-accent"],
  "disabled-text": ["--karatala-button-disabled-text"],
  "disabled-background": ["--karatala-button-disabled-surface"],
  "input-text": ["--karatala-color-field-text"],
  "input-background": ["--karatala-color-field", "--karatala-color-popup-field"],
  "popup-text": ["--karatala-color-popup-text"],
  "popup-background": ["--karatala-color-popup"],
  "panel-text": ["--karatala-color-text"],
  "panel-background": ["--karatala-color-background"],
  "button-text": ["--karatala-button-text"],
  "button-background": ["--karatala-button-surface"],
};
export type ThemeSettings = { colors: Record<string, string>; radii: Record<string, number> };
const presets: Record<string, ThemeSettings> = savedPresets;

// Only the same-origin catalog parent can edit a preview. No application settings or storage are used.
export function themeEditing(node: HTMLElement, value: { variant: "rachana" | "komandir"; palette: string }) {
  const window = node.ownerDocument.defaultView!;
  const root = node.ownerDocument.documentElement;
  const previousUiTheme = root.getAttribute("data-ui-theme");
  root.setAttribute("data-ui-theme", "theme-experiment");
  const properties = [...Object.values(roleProperties).flat(), ...radiusRoles.map(role => `--karatala-radius-${role}`)];
  const originals = new Map(properties.map(property => [property, root.style.getPropertyValue(property)]));
  const canvas = node.ownerDocument.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d")!;
  let frame = 0;
  function setColor(key: string, color: string) { for (const property of roleProperties[key] ?? []) root.style.setProperty(property, color); }
  function restore() { for (const [property, original] of originals) { if (original) root.style.setProperty(property, original); else root.style.removeProperty(property); } }
  function hex(color: string) { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); const channels = context.getImageData(0, 0, 1, 1).data; return "#" + Array.from(channels.slice(0, 3), channel => channel.toString(16).padStart(2, "0")).join(""); }
  function report() {
    const style = window.getComputedStyle(root);
    const colors = Object.fromEntries(colorRoles.flatMap(role => colorParts.map(part => [`${role.key}-${part}`, hex(style.getPropertyValue(roleProperties[`${role.key}-${part}`]![0]!).trim())])));
    const radii = Object.fromEntries(radiusRoles.map(role => [role, Number.parseFloat(style.getPropertyValue(`--karatala-radius-${role}`))]));
    window.parent.postMessage({ type: "karatala-theme-settings", colors, radii }, window.location.origin);
  }
  function size() { window.parent.postMessage({ type: "karatala-theme-height", height: Math.ceil(node.getBoundingClientRect().height) }, window.location.origin); }
  function receive(event: MessageEvent) {
    if (event.source !== window.parent || event.origin !== window.location.origin || !event.data || typeof event.data !== "object") return;
    if (event.data.type === "karatala-theme-read") { report(); size(); return; }
    if (event.data.type !== "karatala-theme-edit") return;
    const settings = event.data as Partial<ThemeSettings>;
    for (const role of colorRoles) for (const part of colorParts) { const key = `${role.key}-${part}`; const color = settings.colors?.[key]; if (typeof color === "string" && /^#[\da-f]{6}$/i.test(color)) setColor(key, color); }
    for (const role of radiusRoles) { const radius = settings.radii?.[role]; if (typeof radius === "number" && Number.isFinite(radius) && radius >= 0 && radius <= 24) root.style.setProperty(`--karatala-radius-${role}`, `${radius}px`); }
  }
  window.addEventListener("message", receive);
  const observer = new ResizeObserver(size);
  observer.observe(node);
  function update(next: typeof value) {
    restore();
    const preset = presets[`${next.variant}/${next.palette}`];
    if (preset) {
      for (const [key, color] of Object.entries(preset.colors)) setColor(key, color);
      for (const [key, radius] of Object.entries(preset.radii)) root.style.setProperty(`--karatala-radius-${key}`, `${radius}px`);
    }
    window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(() => { report(); size(); });
  }
  update(value);
  return { update, destroy() { observer.disconnect(); window.cancelAnimationFrame(frame); window.removeEventListener("message", receive); restore(); if (previousUiTheme === null) root.removeAttribute("data-ui-theme"); else root.setAttribute("data-ui-theme", previousUiTheme); } };
}
