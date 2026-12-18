# ZIP

```ts
import { readZip, writeZip, type ZipRules } from "@karatala/karatala-ts/zip";

const rules: ZipRules = {
  maxArchiveBytes: 256 * 1024 * 1024,
  maxEntries: 10000,
  maxTotalBytes: 256 * 1024 * 1024,
  maxFileBytes: path => path === "theme.ini" ? 1024 * 1024 : 512 * 1024, // optional
  checkPath(path) { if (!isSafePath(path)) throw new Error(`The file name ${JSON.stringify(path)} in the ZIP is not allowed.`); },
  error: problem => new Error(problem === "limit" ? "The ZIP is too large." : "Cannot open this ZIP. It is damaged, encrypted, or uses an unsupported ZIP format."),
};
const files = await readZip(bytes, rules, signal); // Map of path to bytes
const archive = writeZip(files, rules);
```

`readZipEntries(bytes, rules)` returns the checked entries with their packed bytes, for a caller that unpacks in its own way.

Source: Rachana `src/infrastructure/storage/project-zip.ts`, KoMandir `folder-sync/src/platform/icon-theme-zip.ts` and the ZIP reader of the shelved web-updater. License: [LICENSE](../../LICENSE).
