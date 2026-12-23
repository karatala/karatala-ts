import { expect, test } from "bun:test";
import { resolve } from "node:path";
import { HOVER_GUARD, SHARED_HOVER_GUARD, checkHoverStyles, unguardedHoverSelectors } from "../check-hover-styles";

test("all hover rules of the shared packages need a real mouse", async () => {
  const { checked, violations } = await checkHoverStyles(resolve(import.meta.dir, "../../packages"), ["ui/src", "ui-rachana/src", "ui-rachana/styles", "ui-theme", "ui-bootstrap/src"]);
  expect(checked).toBeGreaterThan(50);
  expect(violations).toEqual([]);
}, 60_000);

test("the check rejects hover without the guard and hover mixed with active or keyboard focus", () => {
  expect(unguardedHoverSelectors(".tab:hover, .tab.is-active { color: red; }")).toHaveLength(1);
  expect(unguardedHoverSelectors(".tab:is(:hover, :focus-visible) { color: red; }")).toHaveLength(1);
  expect(unguardedHoverSelectors(':where([data-ui-hover="true"]) .pane::-webkit-scrollbar-thumb:hover, .tab:hover { color: red; }')).toHaveLength(1);
});

test("the check accepts both guards, a guarded scrollbar and comments", () => {
  expect(unguardedHoverSelectors(`.tab:is(${HOVER_GUARD}, :focus-visible) { color: red; } .tab${SHARED_HOVER_GUARD} { color: red; }`)).toEqual([]);
  expect(unguardedHoverSelectors(':where([data-ui-hover="true"]) .pane::-webkit-scrollbar-thumb:hover { color: red; } /* .tab:hover { } */')).toEqual([]);
});
