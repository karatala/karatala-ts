# Common module transfer

Owner: karatala-ts owns source, public contracts, provenance and portable checks. Applications own connection, release assets, saved data, permissions and native acceptance. The existing KoMandir SHARED-REPOSITORY-REVIEW.md M02-M08 and Rachana SHARED_REPOSITORY_PLAN.md remain the source baseline; this file does not duplicate their application plans.

| Module | Found/matched | Extracted | Consumer connection | Verified |
| --- | --- | --- | --- | --- |
| M02 release discovery/orchestration (shelved 2026-12-18, branch shelved/web-updates) | ✅ Rachana independent core | ✅ Was @karatala/karatala-ts/web-updater root, byte-identical source | ✅ Rachana and Shravanam import the public core; [ ] KoMandir | ✅ Release/runtime/save-order checks and Rachana consumer checks passed; Shravanam source connection reviewed |
| M03 Bun/ZIP and optional Capacitor (shelved 2026-12-18, branch shelved/web-updates) | ✅ Rachana independent host entries | ✅ Were explicit /bun, /zip, /capacitor entries, byte-identical source | ✅ Rachana host entries; Shravanam Bun desktop and Android/Capgo adapters with readiness/save barriers; [ ] KoMandir | ✅ Rachana package types and Bun/ZIP recovery checks passed; Shravanam source connection reviewed; [ ] native/Capacitor lifecycle acceptance |
| M04 offline shell | ✅ Three existing policies retained | ✅ @karatala/karatala-ts/offline-shell source generators | ✅ Shravanam listed shell; Rachana cached production and network-first development shells | ✅ Generated-script checks and isolated real-worker browser checks in both consumers; [ ] target-device acceptance |
| M07 browser picker/drop | ✅ Shravanam filter boundary identified | ✅ @karatala/karatala-ts/browser-files with caller options | ✅ Shravanam media adapter retains its filters and caller types | ✅ Memory checks and consumer picker callback check passed; [ ] native picker/grants |

## Transfer boundaries

- Core import does not load Bun or Capacitor. Importing a package never starts a check, selects an update, registers a worker or opens a picker.
- Automatic update checking is not activation. Retain release URL, checksum, runtime, staging, failed-attempt and rollback checks. The original updater has no caller cancellation API and cannot enforce the application's optional save callback on its own.
- Offline production, development reload and native package deployment are different mechanisms. The extracted workers do not add LAN reload to production or put audio/projects into the shell cache.
- Browser handles, Android URI grants and host paths are distinct. M08 journaled profile writes, guarded executor, archives, privileged approvals and operation recovery stay with their application owners; no all-platform file service is introduced.
- [ ] M05 LAN dev/reload remains a separate transfer. No app IDs, native overlays, device selection, signing or build/deploy entries are copied into the runtime packages.
- M06 Android build/install helpers: ✅ extracted as developer tools in tools/android (android-java.ts unchanged, android-deploy.ts with the application folder, names and build step as parameters; 2026-12-18), with simulated checks in tools/tests/android-deploy.test.ts. [ ] Rachana and Shravanam still use their own scripts/android-java.ts and android-deploy copies; connect them after delivery. [ ] No real device check was made.

## Delivery and acceptance

The initial module set was delivered in 7031990. Rachana connected updater/offline in f37a9993. Shravanam connected offline/browser-files and records its checks in FEATURE_PLAN.md. Source review at Shravanam 2635aaf on 2026-11-29 also confirms updater imports in src/application-updates.ts and desktop/web-updates.js, initialization before App/data and readiness after mounting in src/main.ts, and final application-write/playback barriers before activation. Actual phone activation/rollback remains pending in its feature plan; this source review did not run an update. Existing preparation stashes are retained backups, not pending application connections. Each consumer records its current shared pin in Git; historical transfer commits below are not instructions to move a consumer backwards.

- ✅ Exact source revisions/hashes and adaptations are in module-provenance.json. Package licenses and owning AGENTS files are included.
- ✅ Authorized shared checks passed: 44 tests, 104 assertions; package type checks passed for browser-files, offline-shell and web-updater core/Bun/ZIP. Source updater files remain byte-identical. Rachana's full consumer type check also resolves its existing Capacitor peers. Native lifecycle acceptance remains separate.
- ✅ Consumer connection and browser checks are recorded by [Rachana](https://github.com/karatala/Komprohit/blob/dev/SHARED_REPOSITORY_PLAN.md) in sections 10-11 and by [Shravanam](https://github.com/karatala/shravanam/blob/dev/FEATURE_PLAN.md) in its shared-module section. Application owners maintain those records.
- Web updates are shelved since 2026-12-18. An update was checked only against a SHA-256 from the same GitHub release. The module, its tests and the application files of Rachana and Shravanam are on the branch `shelved/web-updates`; `dev` has no `web-updater` export. The M02 and M03 rows and the notes about the updater record the state before that. `releaseAssetName` is now in `@karatala/karatala-ts/format`.
- [ ] Restore web updates only with a signature made with a key that is kept outside GitHub.
- [ ] Connect KoMandir updater hosts only after its build metadata, startup readiness, watchdog and final save/flush are concrete. An extracted library is not an activated application update feature.
- ✅ Encryption module (2026-12-18): `@karatala/karatala-ts/encryption` is new code, not a transfer, so it has no entry in module-provenance.json. Key file with password and recovery key, records and chunked data, Web Crypto only. Checked in Bun and Deno with known answers. No application uses it yet.
- [ ] Encryption in Shravanam: decide where the key file is stored on each platform, the password prompt at start, what Android background playback does while the data is locked, and whether IndexedDB records or files are encrypted.
- [ ] Encryption in Haribol: write the AutoHotkey reader and writer with Windows CNG from `src/encryption/README.md` and check it with `tests/encryption/vectors.json`.
- [ ] Encryption first-run screen in `@karatala/ui`: set password, show the recovery key one time, unlock, change password, turn encryption off.
- [ ] Encryption: run the tests one time in a browser and in an Android WebView.
- ✅ App data folder (2026-12-19): `@karatala/karatala-ts/app-data-folder` and the two UiDataFolder screens come from Rachana 2e688d47. Shared tests pass. Shravanam uses it on Android.
- [ ] App data folder in Rachana: apply the prepared patch. Its tests gave the same results before and after in a separate copy.
- [ ] App data folder: check Google Drive, a new installation and iOS on devices.
- [ ] Native and target-device acceptance remains application-owned. The agent never pushes or runs a release workflow as part of a source transfer.
