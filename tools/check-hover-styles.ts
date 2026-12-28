// Finds :hover rules that also work after a touch. On a phone such a hover stays on the control after the finger is up.
// Run it from an application folder: bun vendor/shared/tools/check-hover-styles.ts src index.html
// Each argument is a folder, a .css, .svelte or .html file. An argument that starts with ! is a glob of files to skip, for example "!src/demo/**".
import { statSync } from "node:fs";
import { relative, resolve } from "node:path";

/** Put this after :hover of a selector. installHoverInput (@karatala/karatala-ts/dom-input) sets the attribute only for a real mouse. */
export const HOVER_GUARD = ':hover:where([data-ui-hover="true"] *)';

/** The guard of the shared packages: hover also works in an application that does not track the mouse, for example KoMandir. */
export const SHARED_HOVER_GUARD = ':hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *)';

export function unguardedHoverSelectors(css: string): string[] {
  const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{};]+(?=\{)/g) ?? [];
  return selectors.map(selector => selector.trim()).filter(selector => {
    if (!selector.includes(":hover")) return false;
    // A scrollbar pseudo-element cannot take the guard after :hover, so the guard stands before the complete selector.
    if (selector.includes("::-webkit-scrollbar-thumb:hover") && selector.startsWith(':where([data-ui-hover="true"])') && selector.match(/:hover\b/g)?.length === 1) return false;
    return selector.replace(/\s+/g, " ").replaceAll(HOVER_GUARD, "").replaceAll(SHARED_HOVER_GUARD, "").includes(":hover");
  });
}

/** A glow is a blurred shadow: filter drop-shadow, or box-shadow / text-shadow with a blur radius above 0. A 0 2px 0 edge line is not a glow. */
function hasGlow(declarations: string): boolean {
  for (const [, property, value] of declarations.matchAll(/(filter|box-shadow|text-shadow)\s*:\s*([^;]+)/g)) {
    if (property === "filter" && /drop-shadow\(/.test(value)) return true;
    if (property === "filter" && /var\(--[\w-]*glow/.test(value)) return true;
    if (property !== "filter" && /var\(--[\w-]*glow/.test(value)) return true;
    if (property !== "filter") for (const shadow of value.split(/,(?![^(]*\))/)) {
      const lengths = shadow.replace(/\([^)]*\)/g, "").match(/-?[\d.]+(px|rem|em)?/g) ?? [];
      if (lengths.length >= 3 && parseFloat(lengths[2]) > 0 && !/\binset\b/.test(shadow)) return true;
    }
  }
  return false;
}

/** Selector words of buttons that have a background. Words inside :not(...) do not count. */
const surfaceButton = /is-filled|is-primary|is-danger|ui-tool-grid|data-ui-buttons="tool"|ui-segmented|edge-grip|sidebar-grip|floating-toolbar|ui-tab\b|role="?tab/;
/** Hover or pressed rules that make a button with a background glow. Style guide: a button with a background never glows; only a button without a surface (ghost icon, text toggle, close cross) may glow. A rule is checked when the same rule gives the button a background, or when its selector names a button kind with a background. A requested glow has the comment glow-allowed before the selector, for example the red glow of a filled close cross. */
export function glowingButtonRules(css: string): string[] {
  const found: string[] = [];
  for (const match of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
    const rawSelector = match[1];
    const selector = rawSelector.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (/glow-allowed/.test(rawSelector) || !/:hover|aria-pressed="true"/.test(selector) || !/button|\[role="?tab|segment/.test(selector)) continue;
    if (!hasGlow(match[2])) continue;
    const parts = selector.split(/,(?![^()]*\))/).map(part => part.trim()).filter(part => /:hover|aria-pressed="true"/.test(part) && /button|\[role="?tab|segment/.test(part));
    const background = /(^|;)\s*background(-color)?\s*:(?!\s*(transparent|none))/.test(match[2]);
    const glowing = parts.filter(part => background || surfaceButton.test(part.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, "")));
    if (glowing.length) found.push(glowing.join(", "));
  }
  return found;
}

const stylePattern = /<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/g;
export type HoverViolation = { file: string; selector: string; kind?: "touch" | "glow" };

/** Checks source styles, startup HTML and compiled Svelte styles. The Svelte compiler of the folder is used, because it can change a guard that is not inside :global(). */
export async function checkHoverStyles(directory: string, paths: readonly string[]): Promise<{ checked: number; violations: HoverViolation[] }> {
  const skipped = paths.filter(path => path.startsWith("!")).map(path => new Bun.Glob(path.slice(1)));
  const files = new Set<string>();
  for (const path of paths.filter(item => !item.startsWith("!"))) {
    const full = resolve(directory, path);
    if (statSync(full).isFile()) files.add(full);
    else for await (const file of new Bun.Glob("**/*.{css,svelte}").scan({ cwd: full, absolute: true })) if (!/[\\/]node_modules[\\/]/.test(file)) files.add(resolve(file));
  }
  const violations: HoverViolation[] = [];
  let compiler: typeof import("svelte/compiler") | undefined, checked = 0;
  for (const full of [...files].sort()) {
    const file = relative(directory, full).replaceAll("\\", "/");
    if (skipped.some(pattern => pattern.match(file))) continue;
    checked++;
    const source = await Bun.file(full).text();
    let styles = [source];
    if (!file.endsWith(".css")) {
      styles = [...source.matchAll(stylePattern)].map(match => match[1] ?? "").filter(style => style.includes(":hover"));
      if (styles.length && file.endsWith(".svelte")) {
        compiler ??= await import(Bun.resolveSync("svelte/compiler", directory)) as typeof import("svelte/compiler");
        styles = [compiler.compile(source, { filename: full, generate: "client", css: "external" }).css?.code ?? ""];
      }
    }
    for (const style of styles) {
      for (const selector of unguardedHoverSelectors(style)) violations.push({ file, selector, kind: "touch" });
      for (const selector of glowingButtonRules(style)) violations.push({ file, selector, kind: "glow" });
    }
  }
  return { checked, violations };
}

if (import.meta.main) {
  const paths = Bun.argv.slice(2);
  if (!paths.length) { console.error("No folder to check. Give the source folder and the start page, for example: bun vendor/shared/tools/check-hover-styles.ts src index.html"); process.exit(2); }
  const { checked, violations } = await checkHoverStyles(process.cwd(), paths);
  for (const { file, selector, kind } of violations) console.error(`${kind === "glow" ? "glow" : "touch"} ${file}: ${selector.replace(/\s+/g, " ")}`);
  const touch = violations.filter(item => item.kind !== "glow").length, glow = violations.length - touch;
  if (touch) console.error(`${touch} hover rules also work after a touch, so the hover look stays on a phone. After each :hover add the guard, for example .tab${HOVER_GUARD}`);
  if (glow) console.error(`${glow} hover or pressed rules make a button glow. A button with a background never glows: change only its background or text color on hover. Only an icon button without a surface may glow. If a glow was requested, add /* glow-allowed: reason */ before the selector.`);
  if (violations.length) process.exit(1);
  console.log(`Hover styles: ${checked} files, all hover rules need a real mouse.`);
}
