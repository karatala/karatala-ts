import { describe, expect, test } from "bun:test";
import { THEME_COLORS, appThemeLabel, appThemeMode, completeThemeTokens, mixThemeColors, parseAppThemeChoice, resolveAppTheme } from "../../src/app-theme/index.ts";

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

  test("error text is readable on every surface of every theme", () => {
    const luminance = (color: string) => { const [red, green, blue] = [1, 3, 5].map(offset => { const channel = parseInt(color.slice(offset, offset + 2), 16) / 255; return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4; }); return .2126 * red! + .7152 * green! + .0722 * blue!; };
    for (const colors of Object.values(THEME_COLORS)) {
      const tokens = completeThemeTokens(colors);
      for (const surface of ["background", "surface", "popup"]) { const values = [luminance(tokens["danger-text"]!), luminance(tokens[surface]!)]; expect((Math.max(...values) + .05) / (Math.min(...values) + .05)).toBeGreaterThanOrEqual(4.5); }
    }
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
  test("labels", () => {
    expect(appThemeLabel("own", "Shravanam", true)).toBe("Shravanam");
    expect(appThemeLabel("light", "Shravanam", true)).toBe("Светлая");
  });
});
