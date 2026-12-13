// Fails when a native number input appears outside the shared NumberStepper. Use NumberStepper (KoMandir) or UiNumberStepper (Rachana) instead.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dir, "..");
const allowed = new Set(["packages/ui-komandir/src/NumberStepper.svelte"]);
const pattern = /type\s*=\s*["'{]?\s*["']?number["']/;
const found: string[] = [];
function scan(folder: string) {
  for (const name of readdirSync(folder)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const path = join(folder, name);
    if (statSync(path).isDirectory()) { scan(path); continue; }
    if (!/\.(svelte|ts|html)$/.test(name)) continue;
    const file = relative(root, path).replaceAll("\\", "/");
    if (allowed.has(file)) continue;
    readFileSync(path, "utf8").split(/\r?\n/).forEach((line, idx) => { if (pattern.test(line)) found.push(`${file}:${idx + 1}`); });
  }
}
for (const folder of ["packages", "demo/src"]) scan(join(root, folder));
if (found.length) {
  console.error(`A native number input was found. Replace it with the shared NumberStepper (KoMandir) or UiNumberStepper (Rachana), for example <NumberStepper label="Size" min={0} max={100} bind:value />.\n${found.join("\n")}`);
  process.exit(1);
}