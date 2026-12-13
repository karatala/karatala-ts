# KoMandir UI variants

## Purpose

- Own existing KoMandir controls and their local DOM helpers with current behavior and styles.

## Ownership

- package.json lists explicit component, CSS and helper exports. README.md records provenance and integration limits.
- `TextEditor.svelte` extracts the standalone Monaco model/editor lifecycle from KoMandir ContentViewer. The host supplies a lazy engine loader, bundled worker, language registrations and theme; importing this component starts no service or I/O. The component owns visibility-gated creation, controlled plain text, bounded edits, read-only/disabled state, layout and disposal. Keep input text as text, never render it as HTML. Fill mode takes the caller's work-area height and has no manual resize handle. Retain model/selection while hidden; do not focus the editor after a delayed import. Creation is attempted once per mount; a failed editor constructor must dispose its already-created model and preserve the caller's text, without retrying on resize.
- `TextEditor.applyEdit(transform)` applies one synchronous caller-owned text operation to the current model/selection and restores its requested selection and focus. Offsets use the model text without its optional BOM, which stays intact. Reject changes while read-only/disabled, before creation, outside valid offsets, or above maxLength; successful changes emit the normal plain-string input and use one native undo boundary. `focus()` restores focus to an available non-disabled editor without changing its text or selection. Hosts retain formatting policy and their own history. Plain/Markdown views use no empty decoration gutter or scrollbar shadow; host themes must map gutter/ruler backgrounds to their editor surface.
- host.ts owns translation, icon-service and window-state callback contracts. The original Icon renderer and WindowDialog call these ports; the application supplies file/theme requests and persistence. shortcut-codec.ts retains key functions with caller-owned command IDs and validation. icon-picker-host.ts owns IconPicker metadata, validation, search translation, revision-cache and cancellable loading callbacks; icon-theme-search.ts retains its existing grouping and search behavior.

## Local Contracts

- Preserve public props and existing KoMandir theme roles. Keep these variants separate from Rachana controls until a common replacement is chosen.
- Do not import application source, filesystem policy, Settings or native services.
- internal/Portal.svelte, internal/Popover.svelte and overlay-focus form one overlay cluster. Portal and Popover are private building blocks of ContextMenu, Dropdown, MiniPopup, ConfirmPopover, Notification, Tooltip and WindowDialog; they are not exported. Use MiniPopup for an anchored popup (align="center" centers it under its trigger). Dialog was removed on 2026-12-12 because no application used it.
- controls.css retains existing global selectors. Consumers own theme roles and document styling; do not present it as an isolated theme reset.
- Icon gives a supplied applicationUrl priority over the generic theme/type image. Keep the theme image as the loading/error fallback. An explicit value or file reference remains authoritative; never launch a program to read its icon.
- select-presentation.css owns the selected Rachana field and compact menu-row style for Dropdown and UiSelect. Dropdown retains its keyboard/pointer handlers and overlay stack. Native variables supply colors; --karatala-radius-* supplies corners with source-compatible fallbacks. The private outlined chevron uses bundled KoMandir geometry without an application icon service.
- Copy the full local dependency closure. Only application-dependent code needs an adapter; extraction does not require a behavior redesign.
- IconPicker requires provideIconPickerHost before mounting. The application owns its icon catalog, allowed values, loaders, revision cache and active theme. Keep original request cancellation, debounce, batching and explicit commit behavior. Imports must not start a load.
- Tooltip requires an array in bindings and defaults for every ID in commands, including an empty array when unassigned. Retain this caller contract when checking the string-keyed maps under noUncheckedIndexedAccess.

- ColorPicker is the selected common color editor. Its private core owns drafts, RGB/OKLCH, canvas and Apply/Cancel. The Rachana wrapper supplies its native popup cluster through required snippets. Keep controls.css out of that helper import graph. MiniPopup and windows supply a distinct local field surface. Editable fields use a bottom focus line, without a full outline or surrounding border.
- ColorPicker onPreview is optional and does not replace onChange. Valid draft edits notify it immediately; Cancel and Discard restore the opening value through it. A changed or invalid draft asks before closing, Escape, outside click or trigger dismissal; Escape in the question keeps editing. onChange still runs only on Apply. draggable defaults to false; opt-in MiniPopup headings and ColorPicker tool rows support pointer capture and arrow-key movement within the viewport, with root zoom applied.
- The picker has one compact tool row with an eyedropper icon, swatch, short Hex input, standard RGB/OKLCH segments and a red close icon with hover glow. Keep the accessible popup name without a visible title. MiniPopup showHeader=false hides only its default header; returning false from onClose vetoes dismissal.
- Optional colorSampler supplies a cancellable sample(signal) capability. browserColorSampler selects the browser implementation at the host boundary; no sampling starts on import. Keep MiniPopup pending during sampling so native focus changes do not dismiss the editor. Missing support has a disabled action with recovery guidance.

## Verification

- Distinguish source extraction, application connection and runtime checks. Run install/build/device checks only when requested.
- `bun test packages/ui-komandir/tests/application-icon.test.ts` checks rendered application icon priority, retained fallback markup and explicit overrides with an in-memory host. Browser checks cover loading/error events. These checks do not read or launch real applications.

## Child DOX Index

- `src/internal/AGENTS.md`: shared picker state, rendering adapters and optional popup movement without document-wide styles.
- Button has no separate IconButton. Use icon for the square icon-only shape, label for the accessible name and ghost for a transparent icon surface.
- tab-surface.css owns the KoMandir folder tab look: inactive 27 px and selected 30 px tabs, the accent top border that follows the corners, a close icon button shown on hover or focus, and the opt-in .ui-tab-row that overlaps the following .ui-tab-content-header by 3 px. context-menu.css makes menu rows flex itself, so icon gaps and the submenu arrow do not depend on application button styles.
- Keycap (KoMandir) and UiKeycap (Rachana) share one key shape: a solid 4 px edge below the key and no blur shadow on new keys. pulsing starts the repeated press animation used during shortcut recording. large uses --ui-font-normal; the default uses --ui-font-small.
- A button with a surface sinks to 94 percent scale for 80 ms while pressed (transform only, no layout change). Buttons without a surface, grouped segments, steppers, tabs and menu rows do not move. Reduced motion turns it off.
- Tooltip and UiTooltip: a right click on a button without its own context menu pins the tooltip. The listener runs in the bubble phase, so an application menu that prevents the default wins; [data-hold-context] keeps its menu. A right press on the shown target does not close it, so it does not flicker. A long touch hold shows the hint without stopping pointerup, so a button with its own hold action (data-hold-action in Rachana) still finishes it; only the click after a hint is suppressed, and in Rachana a data-hold-action button keeps its click too.
- Icon is the merged icon renderer. Besides theme, file and application icons it takes path (24 x 24 filled geometry, as Rachana UiIcon) and src (a monochrome image drawn in the text color); both skip the icon service. label makes any icon an accessible image. Rachana UiIcon stays the host-free variant for path and src only.
