import { describe, expect, test } from "bun:test";
import presets from "../../../ui-theme/presets.json";
import { SHARED_THEME_COLORS, appThemeLabel, appThemeRoles, derivedThemeRoles, mixThemeColors, appThemeMode, appThemeVariables, parseAppThemeChoice, resolveAppTheme } from "../../src/app-theme/index.ts";

describe("app theme", () => {
  test("roles of the shared themes match the approved macOS 15 palettes", () => {
    const light = derivedThemeRoles(SHARED_THEME_COLORS.light, "light"), dark = derivedThemeRoles(SHARED_THEME_COLORS.dark, "dark");
    expect(light["--karatala-color-control"]).toBe("#ffffff");
    expect(light["--karatala-color-control-hover"]).toBe("#f0f0f0");
    expect(light["--karatala-color-edge"]).toBe("#a7a7a7");
    expect(dark["--karatala-color-control"]).toBe("#535353");
    expect(dark["--karatala-color-control-hover"]).toBe("#636363");
    expect(light["--karatala-button-surface"]).toBe("#8c8c8c");
    expect(light["--karatala-color-segment-rest"]).toBe("#9f9f9f");
    expect(light["--karatala-color-segment-hover"]).toBe("#ababab");
    expect(light["--karatala-color-danger"]).toBe("#ff3b30");
    for (const roles of [light, dark]) for (const value of Object.values(roles)) expect(value).toMatch(/^#[0-9a-f]{6}$/);
  });

  test("color mixing checks its input", () => {
    expect(mixThemeColors("#000000", "#ffffff", 50)).toBe("#808080");
    expect(() => mixThemeColors("red", "#ffffff", 50)).toThrow('Theme color "red" is not a 6-digit hex color');
  });
  test("Auto follows the system", () => {
    expect(resolveAppTheme("system", true)).toBe("light");
    expect(resolveAppTheme("system", false)).toBe("own");
    expect(resolveAppTheme("dark", true)).toBe("dark");
    expect(appThemeMode("own", "dark")).toBe("dark");
    expect(appThemeMode("light")).toBe("light");
  });
  test("checks stored values", () => {
    expect(parseAppThemeChoice("light")).toBe("light");
    expect(parseAppThemeChoice("blue")).toBeUndefined();
  });
  test("labels and variables", () => {
    expect(appThemeLabel("own", "Shravanam", true)).toBe("Shravanam");
    expect(appThemeLabel("light", "Shravanam", true)).toBe("Светлая");
    expect(appThemeVariables(SHARED_THEME_COLORS.dark)["--app-theme-on-accent"]).toBe("#ffffff");
  });
  test("shared colors match the approved presets", () => {
    const pairs = [["dark", presets["komandir/dark"].colors], ["light", presets["komandir/light"].colors]] as const;
    for (const [mode, source] of pairs) {
      const colors = SHARED_THEME_COLORS[mode];
      expect([colors.accent, colors.onAccent, colors.background, colors.text, colors.field, colors.popup, colors.button, colors.buttonText, colors.disabled, colors.disabledText]).toEqual([source["accent-background"], source["accent-text"], source["panel-background"], source["panel-text"], source["input-background"], source["popup-background"], source["button-background"], source["button-text"], source["disabled-background"], source["disabled-text"]]);
    }
  });
});
