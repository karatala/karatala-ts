import { expect, test } from "bun:test";
import { showAppIcon } from "../../src/desktop-window/index.ts";

test("each system gets the icon in its own place", () => {
  const places = (platform: string) => {
    const calls: string[] = [];
    showAppIcon({ application: { setDockIcon: () => calls.push("dock") }, window: { setWindowIcon: () => calls.push("window"), setTaskbarIcon: () => calls.push("taskbar") }, icon: new Uint8Array([1]), platform });
    return calls;
  };
  expect(places("darwin")).toEqual(["dock"]);
  expect(places("linux")).toEqual(["window"]);
  expect(places("win32")).toEqual(["window", "taskbar"]);
});
