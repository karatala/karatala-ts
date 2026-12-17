# System open

```ts
import { openFolder, openPath, openUrl, revealPath } from "@karatala/karatala-ts/system-open";

await openPath("C:\\Music\\a.mp3");   // default player
await openFolder("C:\\Music");        // Explorer
await revealPath("C:\\Music\\a.mp3"); // Explorer with the file selected
await openUrl("https://example.com");
```

`openPath`, `openFolder` and `revealPath` accept only full paths (`C:\Music`, `\\server\Music`, `/home/user/Music`). Use `openUrl` for links.

The `*Command` functions return the command without starting it, for tests and logs.

Source: KoMandir `folder-sync/src/platform/system-open.ts` and `file-shell.ts`. License: [LICENSE](../../LICENSE).