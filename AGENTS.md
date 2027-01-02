# Shared TypeScript contracts

## Purpose

- Own portable packages for Rachana, KoMandir, Shravanam and future consumers.

## Ownership

- Each package owns its implementation, contract, provenance and checks. Applications own commands, data, persistence, permissions and activation policy.
- `packages/karatala-ts/AGENTS.md` owns all shared non-UI logic as one package, `@karatala/karatala-ts`, with one import path per module: date-format, format, atomic-write, zip, encryption, app-data-folder, process, system-open, file-dialog, desktop-window, localization, preferences, dom-input (M01 and the native context menu policy), browser-files and offline-shell. Web updates are shelved on the branch `shelved/web-updates`. New non-UI logic becomes a module there, not a new package. Applications own stored settings and their fields.
- `packages/ui-theme/AGENTS.md` owns the button color rules and the control sizes; the colors are in app-theme. docs/UI_GUIDE.md owns common usage rules; application catalogs retain product approval. All shared presentation reads the --karatala-color-* tokens. UiSelect and UiDropdown share the selected Rachana presentation and KoMandir chevron.
- `packages/ui-rachana/AGENTS.md` and `packages/ui/AGENTS.md` own the preserved UI variants from each application. Extract ready components with their dependency closure; compare variants only when choosing a common replacement or changing behavior.
- `packages/ui-bootstrap/AGENTS.md` owns the independent static/DOM loading and emergency UI. Applications load its inline connection before their framework graph and own fatal-error policy and platform callbacks.
- `demo/AGENTS.md` owns individual component pages, shared family pages and isolated live previews. scripts/update-catalog.ts generates its runtime component/props/usage index.
- `tools/AGENTS.md` owns optional repository synchronization, the icon generator and the Android developer tools in tools/android. docs/REPOSITORY_SYNC.md owns its setup and operating limits. It is not a runtime package dependency.

## Local Contracts

- Public Svelte controls use the Ui prefix in filenames, exports and component identifiers. Hotkey assignment uses UiHotkeyEditor and hints use UiHotkeyHint. Private helpers keep their focused names; native HTML tags are unchanged.
- Component renames must preserve native key values such as "ContextMenu", translated message keys and ordinary interface captions. Check those strings separately from component identifiers.

- Never import application source. Importing a package must not start services, request permissions or perform I/O.
- Keep packages independently consumable. A DOM helper must not require Svelte, Bun, native bridges or Android tools at runtime.
- Preserve source licenses and notices. Keep generated files, local settings and node_modules outside Git.
- Keep APIs focused. Shared controls must follow their approved contract; do not combine incompatible behaviors with many flags.
- Record extraction, consumer connection and verification separately. Consumers pin a commit available from upstream.
- Color and behavior experiments stay in the demo until the user selects them for an application. Add required shared mechanisms as opt-in extensions with unchanged defaults. Do not advance application pins or apply trial styles as part of an experiment.

## Work Guidance

- Read the nearest contract before editing. Update ownership and source records when behavior changes.
- Before editing, fetch this repository and initialized karatala submodules. Inspect branches, upstreams, incoming/outgoing commits and local changes. Fast-forward only clean task branches. Preserve application pins unless dependency adoption is in scope. Do not automatically stash, rebase, reset or switch branches. Before handoff, report local changes and unpublished dependency commits.
- Use simple English. Do not hard-wrap prose or use em dashes.
- Commit completed requested changes locally. Run installation, builds and deployment only when requested.
- The user permits automatic publication of this repository (2026-12-30). After you commit a completed change on dev, run bun tools/repo-sync.ts publish without another question. From an application, use the path of its copy, for example bun vendor/shared/tools/repo-sync.ts publish. The command fetches, merges origin/dev, pushes and tries again when another project was first. Do not rebase commits: an application can already pin them. Never force push.
- Before publication, run the focused tests of the changed module when it has them. A documentation change needs no tests. Commit a new look or new behavior only after the user approves it. Publish bug fixes at once. The command sends all commits on dev, so keep unfinished work uncommitted. Only one task at a time commits and publishes from one copy.
- When publish reports a conflict, agree on the result with the project that made the other change. Ask the user only when the choice changes the look or the behavior. Set an application pin only to a commit that is already on origin/dev. This permission does not include the application repositories.

## Child DOX Index

- `docs/PROJECT_LAYOUT.md`: common task, command and folder names of all applications.
- `tools/AGENTS.md`: cross-platform Git synchronization, local registry and isolated checks; icons from SVG files; Android JDK selection and debug deployment for application scripts.
- `packages/karatala-ts/AGENTS.md`: shared non-UI modules (date-format, format, atomic-write, zip, encryption, app-data-folder, process, system-open, file-dialog, desktop-window, localization, preferences, dom-input, browser-files, offline-shell) and their tests.
- `packages/ui-theme/AGENTS.md`: button color rules, corner sizes and the token list.
- `packages/ui-rachana/AGENTS.md`: preserved Rachana component variants.
- `packages/ui/AGENTS.md`: preserved KoMandir component variants and overlay cluster.
- `packages/ui-bootstrap/AGENTS.md`: first-paint and emergency DOM controls without a framework runtime.
- `demo/AGENTS.md`: local component catalog and memory-only examples.
