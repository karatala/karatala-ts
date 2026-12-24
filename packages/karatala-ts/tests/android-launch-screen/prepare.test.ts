import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applyAndroidLaunchScreen } from "../../src/android-launch-screen/prepare";

const template = '<resources>\n    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">\n        <item name="android:background">@drawable/splash</item>\n    </style>\n</resources>\n';

test("the Capacitor logo background becomes black with the application icon, once", async () => {
  const root = await mkdtemp(join(tmpdir(), "launch-screen-"));
  await mkdir(join(root, "app/src/main/res/values"), { recursive: true });
  const path = join(root, "app/src/main/res/values/styles.xml");
  await writeFile(path, template);
  expect(await applyAndroidLaunchScreen(root)).toBe(true);
  const changed = await readFile(path, "utf8");
  expect(changed).not.toContain("@drawable/splash");
  expect(changed).toContain('windowSplashScreenBackground">#000000');
  expect(changed).toContain('windowSplashScreenAnimatedIcon">@mipmap/ic_launcher<');
  expect(await applyAndroidLaunchScreen(root)).toBe(false);
  expect(await readFile(path, "utf8")).toBe(changed);
});