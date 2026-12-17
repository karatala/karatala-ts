# Atomic write

```ts
import { writeFileAtomic } from "@karatala/karatala-ts/atomic-write";

await mkdir(dirname(path), { recursive: true });
await writeFileAtomic(path, JSON.stringify(settings));
```

The file has the complete new content, or the old content if something failed. On macOS and Linux the new file is private to its owner; pass another mode as the third argument, for example `0o644`.

When the application can save the same file again before the first save ends, run the saves one after another. Otherwise the last finished save wins.

Source: KoMandir `folder-sync/src/execution/execution-manager.ts` and `toolbar-file.ts`, Rachana `desktop/project-files.ts`. License: [LICENSE](../../LICENSE).
