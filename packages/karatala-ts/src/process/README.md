# Process

Starts helper programs without a console window.

```ts
import { ProcessError, runProcess } from "@karatala/karatala-ts/process";

const result = await runProcess("ffprobe", ["-v", "error", "-show_format", file], { timeoutMs: 10_000, maxOutputBytes: 256 * 1024, signal });
if (result.exitCode !== 0) throw new Error(result.stderr);
```

- Default time limit 60 s, default output limit 1 MiB for standard output and for standard error.
- On time limit, output limit or abort the whole process tree stops and the promise rejects with `ProcessError` (`code` is timeout, output-limit or aborted).
- `launchDetached(command, args)` starts a program that keeps running, such as Explorer.

Source: KoMandir `folder-sync/src/archive/process.ts` and Windows helper launchers. License: [LICENSE](../../LICENSE).