# App data folder

## Purpose

- Own the data folder of an application: the choice of a folder, its marker, verified writes, Move, Merge and Back up, and `settings.json`.

## Ownership

- Source: Rachana 2e688d47 (`src/infrastructure/storage/profile-transfer.ts`, `native-profile-storage.ts`, `preference-storage.ts`, `desktop/settings.ts`, `native/android/{ProfileStorage,NativeProfilePlugin,NativeSettingsPlugin}.java`, `native/ios/{NativeProfile,NativeSettings}.swift`).
- `transfer.ts` plans a transfer from two file lists and has no file access. `client.ts` is the page side of the native plugin. `settings-store.ts` keeps settings in memory and joins writes. `russian.ts` has the Russian texts of the native messages and of the two screens. `node.ts` reads and writes `settings.json` in a desktop host. `prepare.ts` fills the names of an application into the files in `native/`.
- Applications own the names and options, the files in the folder, the merge rules, the busy state, the place of the screens and the files that they keep private. Passwords, sign-ins and access grants do not go into the folder.

## Local Contracts

- The folder format is the saved data of people. Do not change `<appId>-profile.json`, `.<appId>-old-N`, `settings.json` version 1 or the saved location keys without a decision of the user.
- `native/` files are templates. Placeholders look like `__APP__`; `prepare.ts` owns the list. Do not put an application name, a file of one application or a product feature there.
- The defaults (`localOnly`, one profile in the chosen folder, all old copies kept) are the earlier Rachana behavior. A new behavior needs an option that is off by default.
- `oldFolder` (Android, off by default) names one folder in the profile root, for example `.old`. After a verified write the replaced file moves from `<name>.<appId>-old-N` beside the file into `<oldFolder>/<same relative folder>/<name>.<yyyy-MM-dd_HH-mm-ss>` (local time, `-2` and up on a collision). The copy stays beside the file until the new file is complete, so recovery after an interrupted write is unchanged. A provider that cannot move gets a checked copy and a removal of the source. A failed move only logs a warning. `settings.json` and `settings.json.backup` get no dated copies: after a verified write the replaced file is removed, because the backup file already has the previous settings. `noOldCopies` names more root folders with this rule, for data that keeps its own earlier versions. `moveOldCopiesToOldFolder` moves the copies of earlier versions (beside the files and in `.<appId>-old` subfolders) once, keeps the newest copy of a missing file, skips `revisions/` and removes the emptied `.<appId>-old` folders. `cleanOldFolder(maxAgeMs)` removes older files by the time in their name (else the file time) and then empty folders; run it on the writer thread. Transfers skip the folder because it is not a transfer root. Rachana uses `.old` since 2026-12-25 by the user's choice; KoMandir and Shravanam keep their earlier behavior.
- Android `ProfileStorage.write` copies and compares in blocks of 64 KiB, so a write never keeps extra complete copies of a file in memory. `write(path, File)` takes the bytes from a private file of the application and `readPart(path, offset, length)` gives one part and the complete size; use them for files larger than some megabytes, because Android limits the memory of one application.
- With `perDevice` a device writes only into the profile that has its own device key. When another device takes a profile, the first one stops with a clear message. The device key is a hash of the application name and the Android ID, never the ID itself.
- Never write into a folder that has files and no marker. Move, Merge and Back up always make a new folder and leave the old one unchanged. The new folder opens only after the next start (`next-tree`), and the old one stays in use if it cannot open.
- A message for a person must have a Russian text in `russian.ts`; a test checks this.
- `localOnly: false` allows cloud applications. They can refuse a rename or give a pipe instead of a file. The bytes are always read again after a write. [ ] Check Google Drive on a device.

## Verification

- `bun test tests/app-data-folder` from packages/karatala-ts: transfer plans with the Rachana rules, questions at the first start, busy and failed transfers, settings writes, the settings file and the prepared native text.
- Java is compiled by the Android build of an application. [ ] Swift was not compiled after the transfer, because this needs a Mac.

## Child DOX Index

- No child scopes.
