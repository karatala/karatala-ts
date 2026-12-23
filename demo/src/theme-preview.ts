import { applyThemePalette, type AppThemePalette } from "@karatala/karatala-ts/app-theme";
import "@karatala/ui-theme/tokens.css";

/** The shared theme for each palette name in the demo addresses. */
export const demoPalettes: Readonly<Record<string, AppThemePalette>> = { original: "rachana", shravanam: "shravanam", komandir: "komandir", dark: "dark", light: "light" };

/** Shows one shared theme on the document of an example, the same way as the applications. The document gets its old attributes back when the example goes away. */
export function themePalette(node: HTMLElement, value: { variant: "rachana" | "komandir"; palette: string }) {
  const root = node.ownerDocument.documentElement;
  const names = ["style", "data-karatala-theme", "data-ui-theme", "data-karatala-buttons", "data-karatala-roles", "data-karatala-tokens"];
  const previous = names.map(name => [name, root.getAttribute(name)] as const);
  function update(next: typeof value) {
    root.setAttribute("data-karatala-theme", next.variant);
    applyThemePalette(root, demoPalettes[next.palette] ?? (next.variant === "rachana" ? "rachana" : "komandir"));
  }
  update(value);
  return { update, destroy() { for (const [name, original] of previous) if (original === null) root.removeAttribute(name); else root.setAttribute(name, original); } };
}
