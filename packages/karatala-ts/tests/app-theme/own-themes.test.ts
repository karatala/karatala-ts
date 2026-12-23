import { afterAll, expect, test } from "bun:test";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { THEME_COLORS, THEME_TOKEN_GROUPS, completeThemeTokens, createStoredThemeFolder, formatThemeFile, ownThemeTokens, parseAppThemeChoice, parseThemeFile, readThemeFolder, readThemeSelection, themeNameProblem } from "../../src/app-theme/index.ts";
import { createThemeFolder } from "../../src/app-theme/node.ts";

const root = await mkdtemp(join(tmpdir(), "own-themes-"));
afterAll(() => rm(root, { recursive: true, force: true }));

test("a theme file keeps the base, the shared colors and the colors of one application", () => {
  const theme = { name: "Night", base: "rachana" as const, colors: { "list.background": "#010203", accent: "#3399ff" } };
  const text = formatThemeFile(theme);
  expect(text.indexOf("accent=")).toBeLessThan(text.indexOf("list.background="));
  expect(parseThemeFile("Night", text)).toEqual(theme);
  expect(parseThemeFile("Night", `\uFEFF${text.replaceAll("\n", "\r\n")}`)).toEqual(theme);
});

test("a wrong theme file says what to correct", () => {
  expect(() => parseThemeFile("Bad", "[Colors]\naccent=#3399ff")).toThrow("Base=dark");
  expect(() => parseThemeFile("Bad", "[Theme]\nBase=blue")).toThrow('the base theme "blue" is not known');
  expect(() => parseThemeFile("Bad", "[Theme]\nBase=dark\n[Colors]\naccent=red")).toThrow('accent has the value "red"');
  expect(() => parseThemeFile("Bad", "[Theme]\nBase=dark\n[Colors]\nacent=#3399ff")).toThrow('the color name "acent"');
});

test("a theme name is a safe file name", () => {
  for (const name of ["My theme", "Тёмная 2"]) expect(themeNameProblem(name)).toBeUndefined();
  for (const name of ["", " a", "a/b", "..\\a", "con", "NUL.x", ".hidden", "end.", "a".repeat(61)]) expect(themeNameProblem(name)).toBeDefined();
});

test("each theme is one file, and a damaged file does not hide the others", async () => {
  const path = join(root, "themes"), folder = createThemeFolder(path);
  expect(await readThemeFolder(folder)).toEqual({ themes: [], problems: [] });
  const text = formatThemeFile({ base: "dark", colors: { accent: "#112233" } });
  await folder.write("One", text);
  await folder.write("Two", text);
  await writeFile(join(path, "Broken.ini"), "[Theme]\nBase=nothing");
  expect((await readdir(path)).sort()).toEqual(["Broken.ini", "One.ini", "Two.ini"]);
  const read = await readThemeFolder(folder);
  expect(read.themes.map(theme => theme.name)).toEqual(["One", "Two"]);
  expect(read.problems).toHaveLength(1);
  await folder.remove("One");
  expect((await readThemeFolder(folder)).themes.map(theme => theme.name)).toEqual(["Two"]);
  await expect(folder.write("../Out", text)).rejects.toThrow("Cannot use the theme name");
  await expect(folder.write("Three", "accent")).rejects.toThrow("has no value");
});

test("storage entries can hold the theme files", async () => {
  const values = new Map([["other", "1"]]);
  const folder = createStoredThemeFolder({ keys: () => values.keys(), getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: key => { values.delete(key); } }, "theme-file.");
  await folder.write("One", "text");
  expect(await folder.list()).toEqual([{ name: "One", text: "text" }]);
  await folder.remove("One");
  expect([...values.keys()]).toEqual(["other"]);
});

test("derived colors follow a changed color until they are changed too", () => {
  const tokens = ownThemeTokens("rachana", { accent: "#112233" });
  expect(tokens.focus).toBe("#112233");
  expect(tokens["accent-hover"]).not.toBe(completeThemeTokens(THEME_COLORS.rachana)["accent-hover"]!);
  expect(ownThemeTokens("rachana", { accent: "#112233", focus: "#445566" }).focus).toBe("#445566");
  expect(ownThemeTokens("dark", {})).toEqual(completeThemeTokens(THEME_COLORS.dark));
  expect(ownThemeTokens("dark", { "list.background": "#112233" })).toEqual(completeThemeTokens(THEME_COLORS.dark));
});

test("a stored selection drops values that are not valid", () => {
  expect(readThemeSelection({ mode: "dark", name: "Night", colors: { accent: "#112233", text: "red", nothing: "#112233" } }, parseAppThemeChoice, "rachana")).toEqual({ mode: "dark", name: "Night", colors: { accent: "#112233" } });
  expect(readThemeSelection(null, parseAppThemeChoice, "rachana")).toEqual({ mode: "rachana", colors: {} });
});

test("the editor groups contain every shared color once", () => {
  expect(THEME_TOKEN_GROUPS.flatMap(group => group.colors.map(color => color.name)).sort()).toEqual(Object.keys(completeThemeTokens(THEME_COLORS.dark)).sort());
});
