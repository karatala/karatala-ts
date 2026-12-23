import { describe, expect, test } from "bun:test";
import { APP_THEME_CHOICES, THEME_COLORS, appThemeLabel, appThemeMode, completeThemeTokens, mixThemeColors, parseAppThemeChoice, resolveAppTheme } from "../../src/app-theme/index.ts";

describe("app theme", () => {
  test("every theme has the same tokens with full hex colors", () => {
    const themes = Object.values(THEME_COLORS).map(colors => completeThemeTokens(colors));
    const names = Object.keys(themes[0]!).sort();
    expect(names).toContain("neutral-hover");
    for (const theme of themes) { expect(Object.keys(theme).sort()).toEqual(names); for (const value of Object.values(theme)) expect(value).toMatch(/^#[0-9a-f]{6}$/); }
  });
  test("a changed base color gives its own derived colors", () => {
    const { background, text, neutral, accent } = THEME_COLORS.dark;
    const tokens = completeThemeTokens({ ...THEME_COLORS.komandir, background: background!, text: text!, neutral: neutral!, accent: accent! });
    expect(tokens.accent).toBe(accent!);
    expect(tokens.neutral).toBe(neutral!);
  });

  test("error text uses the danger color of the theme", () => {
    for (const colors of Object.values(THEME_COLORS)) expect(completeThemeTokens(colors)["danger-text"]).toBe(colors.danger!);
  });
  test("color mixing checks its input", () => {
    expect(mixThemeColors("#000000", "#ffffff", 50)).toBe("#808080");
    expect(() => mixThemeColors("red", "#ffffff", 50)).toThrow('Theme color "red" is not a 6-digit hex color');
  });
  test("Auto follows the system", () => {
    expect(resolveAppTheme("system", true, "rachana")).toBe("light");
    expect(resolveAppTheme("system", false, "rachana")).toBe("rachana");
    expect(resolveAppTheme("dark", true, "rachana")).toBe("dark");
    expect(appThemeMode("shravanam")).toBe("dark");
    expect(appThemeMode("light")).toBe("light");
  });
  test("checks stored values", () => {
    expect(parseAppThemeChoice("light")).toBe("light");
    expect(parseAppThemeChoice("blue")).toBeUndefined();
    expect(APP_THEME_CHOICES.filter(choice => choice !== "system").sort()).toEqual(Object.keys(THEME_COLORS).sort() as typeof APP_THEME_CHOICES[number][]);
  });
  test("labels", () => {
    expect(appThemeLabel("shravanam", true)).toBe("Shravanam");
    expect(appThemeLabel("light", true)).toBe("Светлая");
  });
});
