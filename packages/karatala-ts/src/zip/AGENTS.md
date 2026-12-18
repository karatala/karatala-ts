# ZIP

## Purpose

- Own one checked reader and writer for small ZIP archives that an application keeps in memory.

## Ownership

- `index.ts` has `readZipEntries`, `readZip`, `writeZip`, `crc32`, `ZipRules` and `ZipEntry`. It uses only standard web APIs. Sources: Rachana `src/infrastructure/storage/project-zip.ts`, its copy KoMandir `src/platform/icon-theme-zip.ts`, and the web-updater `zip.ts`.
- `../web-updater/zip.ts` uses `readZipEntries` with its own rules and unpacks with node:zlib.
- Applications own the limits, the path rule, the error text and what the files mean. Large archives that must not be in memory (Rachana `instrument-zip.ts`) stay with their application.

## Local Contracts

- Standard single-volume ZIP only: stored or deflated files, UTF-8 names. Encrypted entries, ZIP64, symbolic links, other methods and bytes after the end record are refused.
- All checks of structure, paths, counts and declared sizes run before anything is unpacked. The local header must have the same name, method, encryption flag and text encoding flag as the directory. Packed data must be before the directory, and all packed sizes together must fit there, so entries cannot share bytes.
- Unpacking never writes more than the declared size. Each file is checked for size and CRC-32.
- Names that differ only in letter case, a repeated folder, and a file that is also a folder are refused in the reader and the writer.
- Every refusal calls `rules.error` with "damaged", "limit" or "duplicate". The module has no error text of its own.
- The writer stores files without compression.

## Verification

- `bun test tests/zip tests/web-updater` from packages/karatala-ts. The tests build archives with the independent fixture writer of the web-updater tests.

## Child DOX Index

- No child scopes.
