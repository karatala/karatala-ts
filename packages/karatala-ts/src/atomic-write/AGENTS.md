# Atomic write

## Purpose

- Own the safe replacement of one file: the new content is complete, or the old file stays unchanged.

## Ownership

- `index.ts` has `writeFileAtomic`. Sources: KoMandir `src/execution/execution-manager.ts` (flush and bounded retry), `src/toolbar-file.ts` (unique name and cleanup), and Rachana `desktop/project-files.ts` (folder flush).
- Applications own the folder, the order of writes to one file, the file content, locks, journals for several files and the error text shown to the person.

## Local Contracts

- The temporary file is beside the target with a unique name, so the replacement stays on one disk and two writers cannot use the same temporary file. The last writer wins.
- The order is write, flush, close, replace. An error before the replacement removes the temporary file and keeps the original error with its code.
- Only EPERM, EACCES and EBUSY are tried again, five attempts and 200 ms in total.
- A symbolic link at the target is replaced, not followed. Check for links before the call when that matters.
- A process that stops during a write can leave a `<name>.<uuid>.tmp` file. Nothing reads it as data.

## Verification

- `bun test tests/atomic-write` from packages/karatala-ts. The tests simulate a held file; they do not simulate loss of power.

## Child DOX Index

- No child scopes.
