# Unified library: next steps (handoff 2026-12-14)

This file continues the work of the thread "unified shared UI library". The main plan is `docs/UNIFIED_LIBRARY_PLAN.md`. This file holds the working context that the plan does not hold.

## Goal

- One shared UI library: `@karatala/ui` (folder `packages/ui`). Applications and shared controls import merged components directly. Do not add a wrapper only to keep an old name or props. Keep an adapter only when it owns real application or composition behavior.
- One implementation per control. No "crutch" exception rules.
- The user wants work in big batches, with a short commit message in simple English for each commit.

## Working folders and tools

- KoMandir app repo: `T:\1tb bak\programs\bun\folder-sync`, branch `dev`.
- Shared repo (submodule, karatala-ts): `folder-sync\vendor\shared`. Commits stay local. Never push.
- Demo: http://127.0.0.1:3212 (the user's own process). Theme pages: `/theme-preview/rachana`, `/theme-preview/komandir`. After a change of package exports, touch `demo/vite.config.ts` to restart Vite.
- KoMandir dev server: http://127.0.0.1:3210. Start: `$env:FOLDER_SYNC_OPEN_BROWSER='false'; bun run dev:browser` (background).
- KoMandir uses an installed copy of the shared package. After a shared change:
  1. `bun install --ignore-scripts --force` in `folder-sync`.
  2. Restart the dev server. After stop, check that nothing listens on port 3210 (`netstat -ano | Select-String ':3210 .*LISTEN'`). Old bun watch processes can survive the stop; find them with `Get-CimInstance Win32_Process` (command line contains `server.ts`) and stop only your own ones.
  3. Reload the page.
- Checks: `bun run check:demo` in `vendor/shared`; `bun run check:code` in `folder-sync` (3 old warnings are expected).
- Demo catalog: `bun scripts/update-catalog.ts` in `vendor/shared`. Each component in `packages/ui/src` and `packages/ui-rachana/src` needs a live example branch in `KomandirDemos.svelte` or `RachanaDemos.svelte`.
- Browser checks: `:focus-visible` needs real Tab key presses, not `focus()` from JS.

## Rules learned in this thread

- Visual changes are committed only after the user says "ok" (or a clear thanks/continue). Non-visual changes may be committed at once.
- Never commit `vendor/shared/docs/ui-decisions.json` and the parent repo `.vscode/tasks.json` (user files).
- A native checkbox is allowed only inside CheckButton or a table cell (RowSweepHandle).
- Font sizes: only `var(--ui-font-normal, 12px)` and `var(--ui-font-small, 11px)`.
- No decorative borders or shadows. Do not delete files; move them to `T:\1tb bak\programs\bun\.deleted\`.
- Focus look (now in package components): buttons have no outline. A button with a surface rises 2px with the edge color `--karatala-color-edge`. Icon buttons without a surface have no border or bottom line; their icon glows on hover and keyboard focus. Other flat controls, fields, select trigger and stepper show a 2px bottom line in the edge color.

## Done in this thread (latest commits)

- Shared `a418c45`: focus styles moved from the demo trial into components; menu rows use primary fill; ShortcutEditor replaces a shortcut on click; NumberStepper updates a bound value and clears an empty optional field.
- Shared `cc1be72`: NumberStepper shows value and native placeholder in field mode.
- Shared `3a44601`: Rachana UiSwitch wraps shared Switch; CheckMark is internal (`packages/ui/src/internal`); catalog script uses `packages/ui`; ShortcutEditor demo example.
- App `185bc28f`, `6b43adda`, `d1279ed4`, `7922f190`: shared pins, stepper translations, file color rule fields use NumberStepper, review page row mark uses RowSweepHandle, file color icon effect flags use CheckButton.

## Next steps

### Waiting for the user's answer

- ✅ MiniPopup merge (plan line 24), done 2026-12-14 after the user agreed. Proposal was: the shared `MiniPopup` gets the Rachana placement (4 sides, start/center/end alignment, side offset, anchor point, width) and arrow-key navigation between buttons; KoMandir calls (10 places) stay almost the same; `UiMiniPopup` becomes a wrapper that keeps the open state and draws the trigger. Start only after the user agrees.
- [ ] ComboButton look and colors: wait for the user's notes.
- [ ] TextInput and TextArea: compare with what the other applications use.
- [ ] WindowDialog: both versions kept for now.

### Can be done in this workspace

- ✅ Common Button prepared (2026-12-14): the public Button keeps the Rachana size, width, iconSize, shape, caption, fill, flat and tone options, with one native element and the common Icon renderer. Shared controls and both live demo variants import it directly. button.css contains button styles without the document-wide controls.css reset. The unused private Button is archived in the workspace .deleted folder. ✅ The user reviewed the buttons. Icon buttons without a background have no border or focus line; real Tab checks confirmed icon glow in both themes and the existing rise/edge for filled buttons. ✅ KoMandir callers use variant/filled; 121 Rachana callers import the common Button directly with no wrapper. ✅ Both application type checks and web builds pass. Actual application pages and the shared examples were checked for button geometry, disabled states, popup controls and keyboard focus. Rachana retains its native foundation and uses the root color-role adapter and one application Svelte peer. Its dev command runs Vite through Bun. ✅ Shared fixes are published through 979c838; application connections are committed in KoMandir 6648d511 and Rachana 2cbad50d. Both pin 979c838; this status record changes no runtime package. ✅ Shravanam now imports the common UiButton directly; the old ui-rachana renderer and export are archived. [ ] Review the remaining dependent controls.
- ✅ Consumer checks found and fixed two style conflicts: the color editor now retains its circular wheel and square plane inside Rachana's global native-button rules; Settings backup actions use two equal caption columns. Transparent popup close icons stay red. Shared fixes are 05ca210 and 72cc88a. Disabled colors still use each selected theme's palette.
- ✅ Button consumer follow-up (2026-12-15): circular shape no longer forces an inline size (53b3c20). Rachana Play is 50 by 50 px again. Shared and application hover rules retain filled-button colors and remove the second icon glow; UiSegmentedControl forwards standard flat behavior (815888e). Rachana passes flat to its 26 palette choices and 6 composed group actions. Browser checks confirmed the Play rise/edge with unchanged colors, one glow on transparent Rewind, and flat palette segments. Both web builds and application type checks passed; KoMandir retains three earlier fixture/archive warnings. ✅ Published and connected through the application commits above.
- [ ] Font weight per preset, only if the user wants different weights.
- [ ] Check the Keycap press animation for all buttons with a surface and ShortcutHint.
- ✅ Roles for KoMandir (2026-12-14): `@karatala/ui` components read only `--karatala-*`, and KoMandir defines the roles with komandir.css (plan line 14).
- ✅ Remove the component color overrides in `demo/src/theme-review.css` (plan line 17), done 2026-12-14: the theme editor must set the `--karatala-*` roles directly instead of `--theme-editor-*`, so the overrides are not needed.
- [ ] Compact action rows in the Rachana UiContextMenu: only when an application needs them.

### Work in Rachana and Shravanam

- [ ] Rachana settings use UiHotkeyEditor.
- [ ] Remove the UiPickerFilter demo use and move the component to `.deleted`.
- [ ] Replace UiTimelineMarkerName with UiField and UiTextInput in TimelineRuler and ArrangerWorkspace.
- ✅ KoMandir imports use `@karatala/ui`; Rachana's common Button and row-sweep helpers are connected. [ ] Move remaining Rachana controls when their common exports are ready.
- ✅ Shravanam common package connection (2026-12-15): 40 button consumers import @karatala/ui/UiButton.svelte directly, with their explicit sizes unchanged. Its local TextEditor adapter imports @karatala/ui/UiTextEditor.svelte. The dependency, lockfile, root Rachana color-role adapter and application Svelte peer are connected. Type checks pass without warnings; the web build and browser Settings/window checks pass. Personal workspace changes stay outside the commit. The lockfile retains the earlier non-UI package consolidation.
- ✅ Public component naming (2026-12-15): shared fddc104 adds the Ui prefix to public Svelte filenames, exports and identifiers. Assignment uses UiHotkeyEditor; hints use UiHotkeyHint. The old ui-rachana UiButton renderer/export is archived after moving all consumers. Native HTML names and private helpers stay unchanged. All three applications use the new imports. The catalog still has 72 pages and retains saved decision IDs.
- ✅ Rename follow-up: d354dea preserves native ContextMenu key values and icon message keys in shared. KoMandir also keeps its original keyboard key values and translated captions. The live Rachana context-menu example opens from the Menu key and closes with Escape. Shared has zero type errors or warnings; all three consumer type checks and web builds pass, with the three earlier KoMandir fixture/archive warnings.
- [ ] Publish d354dea, refresh the three consumer copies and installed snapshots, then commit the reviewed application files with published pins. The consumer changes are staged; unrelated user changes are excluded. The old Rachana preview tab had a stale offline CSS reference; the current web build opens at http://localhost:5173/ without startup errors and retains the button geometry.
