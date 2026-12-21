import { describe, expect, test } from "bun:test";
import presets from "../../../ui-theme/presets.json";
import { SHARED_THEME_COLORS, appThemeLabel, appThemeMode, appThemeVariables, parseAppThemeChoice, resolveAppTheme } from "../../src/app-theme/index.ts";

describe("app theme", () => {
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
