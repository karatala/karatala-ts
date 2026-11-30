# Rachana UI variants

## Purpose

- Own existing Rachana components copied with their public props, behavior and styles intact.

## Ownership

- The explicit exports in package.json and README.md form this package's current catalog. Source provenance is in README.md.
- host.ts owns only translation, icon geometry and optional window-layout callbacks. It does not import the application language service or icon catalog. styles/legacy.css retains the existing UI rules in source cascade order.

## Local Contracts

- Keep these variants separate from KoMandir controls except the selected common ColorPicker core and select presentation. A shared repository does not require equal behavior or appearance for other controls.
- Accept data and callbacks; do not import application source, translation providers or the editor.
- Preserve the existing theme-role names for now. Consumers supply their theme values and compile Svelte with one peer runtime.
- Copy the complete local dependency closure when adding a component. Isolate a host dependency only when required for that transfer.
- UiCheckboxButton text defaults to its accessible label; an explicit empty text keeps table selection cells compact without losing their label.
- UiCheckboxButton appearance="table" uses the KoMandir comparison-table mark:12px neutral square when unchecked, accent square with a conditional check or mixed dash when selected. It retains UiButton focus/disabled behavior and exposes role=checkbox/aria-checked, without a pressed state or filled action surface. Existing button/compact appearances stay unchanged.
- data-table.css keeps UiButton.ui-table-cell-control flat inside native tables despite application filled/rounded button rules. Retain the active sort color at the same specificity, plus existing shared hover and keyboard-focus behavior. Applications own columns and interactions; do not override the cell control locally.
- UiButton accepts optional bounded square size (20 to 64) and iconSize (12 to 48). Defaults preserve existing controls. UiSegmentedButton inherits these props; the shared segment icon rule follows the supplied icon size. UiHelp can use an explicit MDI path and the same sizing instead of its default question mark. Applications choose responsive geometry without restyling control internals.
- UiSegmentedGroup appearance="plain" removes group and segment backgrounds, including active and hover fills. Keep selected, pointer-hover and keyboard-focus feedback through accent text/icons and the existing focus rules. The default appearance is unchanged; applications opt in without feature CSS overrides.
- UiSelect uses the shared select-presentation.css and outlined DropdownChevron from ui-komandir. UiComboButton applies these only for its combobox role; other grid, list and wheel variants keep their styles. Selection events, pointer gestures, keyboard handling and overlays stay in their existing implementation. Prepared control, field, popup and checkbox corners read --karatala-radius-* with original fallbacks.
- UiTextArea derives the bound native field from Rachana BeatTextEditor and dialogs.css; use native rows and forward attributes/events instead of importing editor state. UiTextInput accepts native time fields.
- UiPositionSlider and UiValueControl keep live onchange callbacks and support optional ongesturestart(initialValue), oncommit(finalValue), and ongesturecancel(). Start precedes the first value change. Pointer release ends once, including a return to the initial value when lifecycle callbacks are present. Keyboard changes and double-click reset are atomic gestures. Escape, pointer cancellation/capture loss, disabling, window blur and destruction cancel active gestures without a commit. Cancel releases pointer capture; the caller owns rollback of live changes. UiPositionSlider keeps its local draft when oncommit is supplied, and old consumers without lifecycle callbacks omit unchanged commits. UiValueControl step defaults to 1 and snaps fractional values relative to min. Neither component owns recording, history, time or plugin state.
- UiValueControl valueText supplies aria-valuetext. Its optional children snippet is noninteractive content before the non-dial track; never nest buttons, fields or menus in the slider. UiParameterTile uses this slot for a small caption and formatted value above a rounded 2 px bar, with the same gesture owner across the complete tile. It fills its parent cell and reads shared theme aliases with Rachana fallbacks. Unit entry, application commands, history and recording remain outside the tile.
- UiStepControl preserves vertical arrow actions and the Rachana horizontal/child composition. UiWheelButton lets mouse and keyboard context actions on an action-enabled trigger reach its application command card; touch context and the open value popup retain their own behavior.
- UiNumberStepper has one Tab stop at the value. Left/Right use step (default 1), Up/Down use largeStep (default step * 10). Modifiers retain text navigation. Keep pointer buttons on the field surface, one composite focus line, native form callbacks, bounds, normalize, drag and commit timing. UiSwitch uses the KoMandir 32 by 19 px track with a 15 px thumb and retains its row hit area. Disabled UiButton states must be visibly muted.
- Compare two variants only when choosing a common replacement or changing a contract. Exhaustive cross-project comparison is not a prerequisite for extraction.
- UiContextMenu sizes its intrinsic content before edge placement. Bound its border box by the visual viewport, root content box and root zoom. Correct measured placement for the fixed containing-block origin, including scrollbar gutters; a trigger near an edge must not compress action labels or overflow the viewport.

- UiColorPicker adapts the selected KoMandir core to UiButton/UiMiniPopup. Import no full KoMandir stylesheet. Apply publishes one value; Cancel or Discard keeps the committed color. A changed or invalid draft asks before implicit dismissal. UiMiniPopup onbeforeclose can veto dismissal before its open state changes. UiMiniPopup initialFocus and restoreFocus default to existing behavior; the picker distinguishes pointer and keyboard opening. Editable fields use only a bottom focus line. Popup/window shells supply a distinct local field surface.
- UiColorPicker exposes optional onpreview and draggable with the same preview/rollback and opt-in tool-row movement as the KoMandir wrapper. Existing consumers that omit them retain their Apply/Cancel behavior and fixed placement.
- UiColorPicker forwards optional colorSampler to the common core. Sampling is a cancellable host capability with an explicit browser helper; it changes the draft, not the commit policy.

## Verification

- Record copied source, consumer connection and runtime checks separately. Run installation/build/device checks only when requested.
- `bun --conditions=browser test packages/ui-rachana/tests/table-checkbox.test.ts` checks table checkbox semantics, conditional check/mixed glyphs, disabled actions, keyboard focus and the unchanged default button appearance.
- `bun --conditions=browser test packages/ui-rachana/tests/control-gestures.test.ts` from the shared root mounts UiPositionSlider, UiValueControl and UiParameterTile with in-memory callbacks. It checks atomic keyboard/reset, fractional values, unchanged legacy commits, return-to-start release, all cancellation paths, stale input after cancellation and the tile's single slider, formatted display and disabled state. It does not check native browser pointer behavior or devices.

## Child DOX Index

- No child scopes.
