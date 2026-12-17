import { expect, test } from "bun:test";
import { definePreference, localStorageStore, memoryStore } from "../../src/preferences/index";

const volume = { defaultValue: 0.8, parse: (value: unknown) => typeof value === "number" && value >= 0 && value <= 1 ? value : undefined };

test("default, check, set, reset and subscription", () => {
  const store = memoryStore();
  const preference = definePreference(store, "player.volume", volume);
  const seen: number[] = [];
  const stop = preference.subscribe(value => seen.push(value));
  expect(preference.get()).toBe(0.8);
  preference.set(0.5);
  expect(preference.get()).toBe(0.5);
  expect(() => preference.set(3)).toThrow("player.volume");
  expect(preference.get()).toBe(0.5);
  preference.reset();
  stop();
  preference.set(0.1);
  expect(seen).toEqual([0.5, 0.8]);
});

test("invalid stored text gives the default", () => {
  const store = memoryStore();
  store.write("player.volume", "not json");
  expect(definePreference(store, "player.volume", volume).get()).toBe(0.8);
  store.write("player.volume", "7");
  expect(definePreference(store, "player.volume", volume).get()).toBe(0.8);
});

test("localStorage errors keep the value in memory", () => {
  const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("full"); }, removeItem() { throw new Error("denied"); } } as unknown as Storage;
  const preference = definePreference(localStorageStore(() => broken), "player.volume", volume);
  preference.set(0.3);
  expect(preference.get()).toBe(0.3);
  preference.reset();
  expect(preference.get()).toBe(0.8);
});
