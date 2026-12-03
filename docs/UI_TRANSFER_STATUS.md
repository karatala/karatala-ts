# UI transfer status

## Window and primary action bounds, 2026-12-01

- ✅ ModalDialog uses the same logical visual-viewport workarea for geometry and shared CSS min/max bounds. A fixed scale/origin probe and 12 physical pixel gutters cover root zoom, moved/restored windows and keyboard-sized viewports without feature CSS overrides. Portrait storage keys, focus and drag/resize remain in their existing owner.
- ✅ Four pure dialog-layout tests pass with 14 assertions. The shared demo type check passes with zero errors and warnings; these checks do not establish native-device acceptance.
- ✅ Consumer browser checks at 320/375 pixels and 150 percent keep dialog edges at 12 physical pixels and the footer inside the viewport. Creating a playlist through that dialog also completed.
- ✅ Primary segmented groups have a real adjacent action/options example beside the default and plain variants. The rectangular button width and precision slider options remain in their own public APIs.

## Held position precision, 2026-12-01

- ✅ UiPositionSlider precision uses one portal popup with separate full-range and fine rulers, ticks, endpoints and live values. The 450ms hold works after coarse movement. Crossing rows during a held drag preserves its position, while full-range edits re-center the fine window. Touch release before adjusting an open ruler keeps the popup open for direct ruler use and Apply or Cancel. Keyboard entry focuses the fine ruler, and Escape restores the original slider. The popup stays inside the viewport, with a finger gap and no layout change.
- ✅ The focused geometry and mounted control suites pass 48 tests with 196 assertions, including coarse/fine boundaries, zoomed widths, bottom-dock placement, portal ownership, idle-hold rearming with mouse/touch event payloads, hold-only release, vertical cancellation, cancel-region resumption, button/Escape cancellation, held native context menus, late events after release/cancel and existing regulator lifecycles. The live slider example includes the optional mode and cancel caption.
- ✅ The optional immediate press mode opens both rulers on mouse and touch down. A tap retains the panel for Apply or Cancel. A drag on the primary timeline keeps the full range. The focused suites pass 51 tests with 212 assertions, including these interactions.
- ✅ An isolated browser fixture with the real control and a synthetic pointer checked bottom-dock flipping at 375 pixels, below placement at 320 pixels, BODY portal/z-index 120, one release commit and no additional commit on cancellation. It does not establish physical touch behavior.
- [ ] Actual browser touch and native WebView acceptance remain consumer checks.

## Card swipe action, 2026-12-01

- ✅ Added UiSwipeAction as a shared-authored wrapper over caller-owned card content and the prepared removal button. A short intentional left swipe retains the removal button, and a long swipe requests removal once on release. Vertical gestures preserve panning and child actions keep their own behavior. Keyboard focus reveals the removal button. Enter, Space or Delete requests removal, and Escape closes the reveal. Domain deletion, confirmation, errors and pending state remain caller-owned.
- ✅ Ten focused policy/mounted tests pass with 39 assertions. They cover proportional thresholds, follow-up click suppression, partial/right/vertical movement, cancellation/capture loss/disable/disposal, child actions and the keyboard alternative. The real component has its own memory-only example and package export.
- ✅ The precision, control-gesture and swipe suites also pass together: 54 tests and 214 assertions. Their shared test DOM keeps Svelte's cached window owner consistent across files while each mounted fixture retains its own cleanup.
- [ ] Physical touch scrolling and native WebView acceptance remain consumer checks.

## Regulator gestures and parameter tile, 2026-11-30

- ✅ Rebased the regulator gesture and parameter tile extensions onto bbea164 without changing their source behavior. Package contracts retain the upstream button, segment, select and corner rules beside the complete gesture lifecycle.
- ✅ Added a real UiParameterTile page with square and wide memory examples, fractional values, disabled state and start/commit/cancel callbacks. Refreshed all 71 catalog pages, including the complete UiValueControl and UiPositionSlider props. Corrected their adaptation records and recorded the shared-authored tile source separately from its visual reference.
- ✅ The focused control suite passes 28 tests with 100 assertions. The updated demo source compiles with no warnings, and its catalog entries include all three regulator lifecycle callbacks.
- ✅ The full demo type check now passes in the consumer checkout with the workspace controls, Monaco and existing cached tooling available. Physical touch and native acceptance remain consumer checks.

## Shared integration review, 2026-11-29

- ✅ Reviewed published commits 002ddd3, 3063db1 and 3013fcc from the Shravanam checkout. TextEditor derives from KoMandir ContentViewer; caller-owned loading, formatting, history and persistence retain the shared boundary. Monaco is an optional peer and is not imported by ordinary controls. The recorded ContentViewer revision matches its CRLF source snapshot hash.
- ✅ Rebased the five local theme/focus commits onto 3013fcc. Preserved both sides of the provenance and Rachana contract conflicts. The previous branch is retained at codex/shared-before-shravanam-rebase-20261129. Application pins are unchanged by this review.
- ✅ Kept plain segmented groups transparent in theme trials and used the editable accent for their focus line. Added the real plain group to Rachana-specific theme samples and a 32 px control / 20 px icon example beside default UiButton geometry. Registered Markdown in the local editor example.
- ✅ Refreshed the 70-page catalog after merging props. Corrected adaptation records for UiButton, UiHelp and UiSegmentedButton, and documented the optional Monaco boundary without changing shared component behavior.
- ✅ Demo type checks passed with zero errors and warnings. Browser checks covered text entry, selection formatting, one-step native Undo, read-only rejection, default and explicit button geometry, and transparent plain groups with accent focus in all three Rachana palettes.
- ✅ Published the combined dev branch through 81d02ae before this preset capture. Consumer pins, native editor keyboard/touch and application adoption of theme/focus experiments remain separate consumer steps.

## KoMandir text editor and responsive buttons, 2026-11-28

- ✅ Extracted the standalone Monaco model/editor lifecycle from KoMandir ContentViewer into ui-komandir/TextEditor. The host supplies a local lazy engine, worker, languages and theme. Text remains plain strings; hidden panels defer initialization and failed or disposed editors release their models.
- ✅ UiButton and UiSegmentedButton accept bounded optional control/icon sizes. UiHelp can use an MDI path. Existing sizes remain the defaults.
- ✅ TextEditor exposes selection-preserving applyEdit and explicit focus for host formatting commands. Its visible Markdown toolbar, application undo boundaries and persistence stay in the consumer. Shravanam uses the same editor in readOnly mode and keeps canvas-colored gutters.
- ✅ The catalog has 70 component pages and the shared demo check has zero errors and warnings. Shravanam browser checks cover input, autosave, reload persistence, Undo/Redo shortcuts, document fill and the toolbar at 320/375px. Consumer source and native-device checks remain recorded in its feature plan.
- ✅ Published through 3013fcc; Shravanam pins that published version. Consumer source and application checks remain in its feature plan.
- [ ] Native WebView keyboard and touch checks remain consumer work.

## Current consumer connections, 2026-11-27

- ✅ KoMandir uses all 35 prepared ui-komandir controls and their helpers/styles. Application hosts retain translations, icon catalogs, settings and persisted window state. Its SHARED-REPOSITORY-REVIEW.md owns acceptance.
- ✅ Rachana connected ui-rachana in 3acb95e7. Its consumers use the package exports; local generic implementations are archived. Live translation/icon providers, the existing window-layout adapter and application theme cascade retain their owners. [Rachana's connection record](https://github.com/karatala/Komprohit/blob/dev/SHARED_REPOSITORY_PLAN.md#rachana-ui-connection) owns browser, type and interaction results.
- ✅ Shravanam uses the prepared Rachana/KoMandir controls, form extensions and independent bootstrap screen. Its own controls were drafts, not approved library sources. [Shravanam's feature plan](https://github.com/karatala/shravanam/blob/dev/FEATURE_PLAN.md) owns connection and generated-HTML failure checks.
- ✅ Context-menu fixes f16dd7d and 56f54d6 retain intrinsic label width and account for viewport, root zoom and scrollbar gutters. Provenance records this adaptation separately from the original source revision. Consumer repositories own their pins and local dependency refresh.
- [ ] Native WebView, touch/pen and platform icon acceptance remain consumer work. Shared semantic aliases and UI_GUIDE.md are available; application adoption of theme/focus experiments remains separate. Preserved variants are not a merged design.

## Rachana source refresh, 2026-11-27

- ✅ Refresh UiStepControl and UiWheelButton from the current Rachana source before reconnecting that consumer. Preserve the shared dependency boundary and record exact provenance.
- ✅ Add horizontal child actions and wheel command-card examples to their existing component pages.
- ✅ Refresh all 68 catalog pages. Shared demo/package types pass with zero errors and warnings.
- ✅ Delivered d529733 before Rachana's connection. Application host and browser acceptance are recorded in its connection plan.

## Independent startup and emergency UI

- ✅ @karatala/ui-bootstrap derives static loading/error presentation, MDI actions and the DOM error field from Rachana. It has no Svelte, Bun or native runtime dependency. Applications supply language, failure text, clipboard/reload/window actions and global exception policy.
- ✅ Standalone lifecycle supports failure before initialization and after complete; a late complete cannot hide an error. Modal focus, background inert restoration and clipboard fallback are covered by six DOM tests with 29 assertions.
- ✅ Added the 68th catalog page, bootstrap/StartupScreen, with a separate no-Svelte preview. Browser checks passed for loading/logo, copy, reload, window callback, recovery after complete and denied clipboard/manual selection. The shared type/Svelte check has zero errors and warnings.
- ✅ Shravanam's generated-HTML checks reject the real application graph and exercise late failures. [ ] Native desktop/Android window acceptance stays with the application.

## Form extensions for Shravanam

- ✅ Extracted UiTextArea from Rachana BeatTextEditor and dialog field styles, with native rows, validation, events and a bound element reference.
- ✅ UiTextInput accepts time; UiCheckboxButton can hide visible text while retaining its label. UiPositionSlider supports fractional steps and optional commit on the native change event, with cancellation and optional reset. Existing defaults remain unchanged.
- ✅ The catalog contains 67 real component pages. The shared Svelte/type check has zero errors and warnings. Source derivations and adaptations are recorded in ui-provenance.json.
- ✅ Form extensions were delivered in 9bfe6d8. Consumer repositories own their pins and browser/device acceptance.


Owner: karatala-ts. This is a source transfer and demo record. Existing Rachana R-family and KoMandir K-family catalogs remain the owners of product approval. The application plans above own connection and acceptance.

## Extracted

- ✅ ui-rachana: all 30 components in src/frontend/ui plus ModalDialog, with local helpers and opt-in UI CSS. Application translation, icon metadata and window layout are context inputs.
- ✅ ui-komandir: all 35 components in src/web/ui, with local helpers/CSS. Icon rendering/service lookup, translation and persisted window state use context callbacks. The existing pure shortcut codec is retained without the product command catalog.
- ✅ Initial 66-component extraction: 46 component files were byte-identical; 20 contained import/host-boundary or type changes, and all 66 style blocks matched their sources. Later extensions and refreshes are recorded above and in ui-provenance.json. The opt-in Rachana stylesheet retains source cascade order.
- ✅ IconPicker: extracted with explicit catalog, validation, cache and signal-aware loading callbacks. Original search/grouping helpers and synonyms are retained. Source and consumer mappings are in ui-connection.md.
- ✅ All 66 components, including IconPicker, are available in 1f1fc62 on origin/dev. The strict Tooltip binding-map annotations added during consumer connection preserve the existing complete-map contract and runtime behavior.
- Application repositories own connection and acceptance records. Keep consumer pins reproducible; only pin delivered shared code. The agent does not push.

## Demo

- ✅ 70 component pages, each with a real shared-package example, import/usage markup, props/defaults and source information.
- ✅ Shared family pages put existing variants beside each other for later comparison. No behavior is normalized for the demo.
- ✅ Preview documents isolate legacy CSS and overlay stacks. Examples use memory-only values, bundled icons and no persisted window keys.
- ✅ Catalog update script rejects a public component without a live example branch.

## Checks on 2026-11-26

- ✅ bun run check:demo: zero errors and warnings for the demo and both UI packages.
- ✅ Browser mounted all 65 standalone preview routes and found the reserved result area on every route. No console errors in that pass.
- ✅ Representative actions: Rachana 150 percent normalized to 100; KoMandir ColorPicker applied #e08040; KoMandir nested menu ran Details; Rachana window Save returned its memory text; KoMandir window opened/closed. These are smoke checks, not an exhaustive behavior comparison.
- ✅ Added IconPicker route: Russian search/alias grouping, theme selection, file-resource selection, invalid-input guidance, Escape retaining the committed value and Inherit. Its component page and iframe also opened without console errors. This does not verify native resource decoding or application requests.
- ✅ Browser checks used the local server on 127.0.0.1:3212 with automatic browser opening disabled. Dependency installation used --ignore-scripts; no production build or deploy ran. This record does not assert that the server is still running.
- [ ] Native-device regressions and platform icon sources require consumer checks; the catalog does not prove them. Application hosts own keyboard, theme and persisted-geometry acceptance.

## Next

- Consumer owners pin delivered shared commits and refresh only the packages they use. Keep host contracts and acceptance records with each application. Archive superseded source only after its callers use the shared implementation.
- [ ] Extend the catalog when another ready component is extracted. Reuse approved controls for new features; keep distinct existing variants focused rather than adding flags to one universal control.

## Selected common color editor, 2026-11-27

- ✅ The user selected KoMandir ColorPicker to replace other color pickers. Its RGB/OKLCH editor, canvas and Apply/Cancel now have one core; UiColorPicker adapts it to the Rachana shell and overlay stack. Private native-control renderers avoid importing KoMandir document CSS into Rachana. Public Button/SegmentedControl APIs retain their behavior.
- ✅ Added the 69th public component page and a nested-picker example in UiMiniPopup. The colors family shows both host wrappers of the same editor. Provenance records retain the original source revisions/hashes and name these adaptations.
- [ ] Publish the prepared shared commit before changing application pins. Replace Rachana native color inputs in SettingsDialog, TrackSettings and FileUiPlayground with UiColorPicker. Theme changes will publish on Apply rather than native live input. KoMandir already uses ColorPicker; no competing picker was found in Shravanam. Keep application callbacks, validation, theme persistence and settings search targets.
- [ ] Refresh local file dependencies and verify consumer styles after publication. Rachana and Shravanam have their own theme focus rules; check them when connecting the prepared field styles.
