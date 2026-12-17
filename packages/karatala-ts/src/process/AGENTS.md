# Process

## Purpose

- Own the start of helper programs for desktop hosts: hidden console, time limit, output limit, cancellation and stop of the whole process tree.

## Ownership

- `index.ts` has `runProcess`, `launchDetached`, `killProcessTree` and `ProcessError`. It follows the KoMandir rules from `src/archive/process.ts` and the Windows helper launchers.
- Applications own what they start, their arguments, the environment and the error text shown to the person.

## Local Contracts

- `windowsHide` is always true. Only an application command "Open terminal" may show a console, with application code.
- `runProcess` resolves with a non-zero exit code as a normal result. It rejects with `ProcessError` codes spawn-failed, timeout, output-limit and aborted, and stops the process tree in each case. Windows uses `taskkill /T /F`; other systems stop the process group.
- Uses only `node:child_process`, so it works in Bun and Node. Nothing happens on import.

## Verification

- `bun test tests/process` from packages/karatala-ts starts small Bun child programs.

## Child DOX Index

- No child scopes.