import { expect, test } from "bun:test";
import { createCatalogLoader, formatMessage, resolveLanguage, translateWith } from "../../src/localization/index";

test("placeholders and catalog lookup", () => {
  expect(formatMessage("Open {name} ({count})", { name: "a.mp3", count: 2 })).toBe("Open a.mp3 (2)");
  expect(formatMessage("Open {name}")).toBe("Open {name}");
  expect(translateWith({ "Open {name}": "Открыть {name}" }, "Open {name}", { name: "a" })).toBe("Открыть a");
  expect(translateWith(undefined, "Close")).toBe("Close");
  expect(translateWith({ toString: "x" }, "constructor")).toBe("constructor");
});

test("language resolution", () => {
  expect(resolveLanguage("ru", ["en", "ru"], "en")).toBe("ru");
  expect(resolveLanguage(["de-DE", "ru-RU"], ["en", "ru"], "en")).toBe("ru");
  expect(resolveLanguage(null, ["en", "ru"], "en")).toBe("en");
  expect(resolveLanguage("fr", ["en", "ru"], "en")).toBe("en");
});

test("catalogs load once and a failed load can be tried again", async () => {
  let calls = 0;
  let fail = true;
  const loader = createCatalogLoader<"en" | "ru">({ ru: async () => { calls++; if (fail) throw new Error("offline"); return { default: { Close: "Закрыть" } }; } });
  await expect(loader.load("ru")).rejects.toThrow("offline");
  fail = false;
  await Promise.all([loader.load("ru"), loader.load("ru")]);
  await loader.load("en");
  expect(calls).toBe(2);
  expect(translateWith(loader.catalog("ru"), "Close")).toBe("Закрыть");
  expect(loader.catalog("en")).toBeUndefined();
});
