import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const capacitorBackground = '<item name="android:background">@drawable/splash</item>';

/**
 * Replaces the Capacitor template start screen (its logo, stretched on white) with a plain black screen with no icon.
 * Run it after `cap add` or `cap sync`. It does nothing when the template was already changed.
 * @param androidRoot The generated Capacitor android folder.
 * @param icon The icon resource shown in the middle. The default is transparent, so the screen is empty. The system crops a launcher icon to a circle, which looks bad for many logos.
 * @returns true when the file was changed.
 */
export async function applyAndroidLaunchScreen(androidRoot = "android", icon = "@android:color/transparent"): Promise<boolean> {
  const path = join(androidRoot, "app/src/main/res/values/styles.xml");
  const styles = await readFile(path, "utf8");
  if (!styles.includes(capacitorBackground)) return false;
  await writeFile(path, styles.replace(capacitorBackground, `<item name="windowSplashScreenBackground">#000000</item>\n        <item name="windowSplashScreenAnimatedIcon">${icon}</item>`));
  return true;
}