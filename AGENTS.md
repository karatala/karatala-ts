# Shared TypeScript contracts

## Purpose

- Own portable packages for Rachana, KoMandir, Shravanam and future consumers.

## Ownership

- Each package owns its implementation, contract, provenance and checks. Applications own commands, data, persistence, permissions and activation policy.
- `packages/dom-input/AGENTS.md` owns M01 and the native context menu policy. Other packages are not approved by its presence.
- `packages/date-format/AGENTS.md` owns the common date and time pattern. Applications own the stored setting and its field.
- `packages/ui-theme/AGENTS.md` owns opt-in color aliases and separate corner presets. docs/UI_GUIDE.md owns common usage rules; application catalogs retain product approval. New shared presentation uses aliases; existing variants keep native color tokens and behavior. UiSelect and Dropdown share the selected Rachana presentation and KoMandir chevron.
- `packages/ui-rachana/AGENTS.md` and `packages/ui-komandir/AGENTS.md` own the preserved UI variants from each application. Extract ready components with their dependency closure; compare variants only when choosing a common replacement or changing behavior.
- `packages/ui-bootstrap/AGENTS.md` owns the independent static/DOM loading and emergency UI. Applications load its inline connection before their framework graph and own fatal-error policy and platform callbacks.
- `packages/web-updater/AGENTS.md` owns release discovery, the separate Bun/Capacitor update entries and ZIP checks. `packages/offline-shell/AGENTS.md` owns explicit worker generation and the three preserved cache policies. `packages/browser-files/AGENTS.md` owns read-only picker/drop mechanisms with caller-owned filters.
- `demo/AGENTS.md` owns individual component pages, shared family pages and isolated live previews. scripts/update-catalog.ts generates its runtime component/props/usage index.
- `tools/AGENTS.md` owns optional repository synchronization. docs/REPOSITORY_SYNC.md owns its setup and operating limits. It is not a runtime package dependency.

## Local Contracts

- Never import application source. Importing a package must not start services, request permissions or perform I/O.
- Keep packages independently consumable. A DOM helper must not require Svelte, Bun, native bridges or Android tools at runtime.
- Preserve source licenses and notices. Keep generated files, local settings and node_modules outside Git.
- Keep APIs focused. Shared controls must follow their approved contract; do not combine incompatible behaviors with many flags.
- Record extraction, consumer connection and verification separately. Consumers pin a commit available from upstream.
- Color and behavior experiments on /themes stay in the demo until the user selects them for an application. Add required shared mechanisms as opt-in extensions with unchanged defaults. Do not advance application pins or apply trial styles as part of an experiment.

## Work Guidance

- Read the nearest contract before editing. Update ownership and source records when behavior changes.
- Before editing, fetch this repository and initialized karatala submodules. Inspect branches, upstreams, incoming/outgoing commits and local changes. Fast-forward only clean task branches. Preserve application pins unless dependency adoption is in scope. Do not automatically stash, rebase, reset or switch branches. Before handoff, report local changes and unpublished dependency commits. Never push unless explicitly requested.
- Use simple English. Do not hard-wrap prose or use em dashes.
- Commit completed requested changes locally. Never push. Run installation, tests, builds and deployment only when requested.

## Child DOX Index

- `tools/AGENTS.md`: cross-platform Git synchronization, local registry and isolated checks.
- `packages/dom-input/AGENTS.md`: DOM focus/hover helpers and their tests.
- `packages/ui-theme/AGENTS.md`: CSS color aliases, corner presets, root boundary and palette ownership.
- `packages/ui-rachana/AGENTS.md`: preserved Rachana component variants.
- `packages/ui-komandir/AGENTS.md`: preserved KoMandir component variants and overlay cluster.
- `packages/ui-bootstrap/AGENTS.md`: first-paint and emergency DOM controls without a framework runtime.
- `demo/AGENTS.md`: local component catalog and memory-only examples.
- `packages/web-updater/AGENTS.md`: web-bundle core and optional native update hosts.
- `packages/offline-shell/AGENTS.md`: production/development shell worker mechanisms.
- `packages/browser-files/AGENTS.md`: browser picker and drop capture.
- `packages/date-format/AGENTS.md`: common date and time pattern variables and rendering.
