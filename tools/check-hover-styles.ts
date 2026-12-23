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

const stylePattern = /<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/g;
export type HoverViolation = { file: string; selector: string };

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
    for (const style of styles) for (const selector of unguardedHoverSelectors(style)) violations.push({ file, selector });
  }
  return { checked, violations };
}

if (import.meta.main) {
  const paths = Bun.argv.slice(2);
  if (!paths.length) { console.error("No folder to check. Give the source folder and the start page, for example: bun vendor/shared/tools/check-hover-styles.ts src index.html"); process.exit(2); }
  const { checked, violations } = await checkHoverStyles(process.cwd(), paths);
  for (const { file, selector } of violations) console.error(`${file}: ${selector.replace(/\s+/g, " ")}`);
  if (violations.length) { console.error(`${violations.length} hover rules also work after a touch, so the hover look stays on a phone. After each :hover add the guard, for example .tab${HOVER_GUARD}`); process.exit(1); }
  console.log(`Hover styles: ${checked} files, all hover rules need a real mouse.`);
}
