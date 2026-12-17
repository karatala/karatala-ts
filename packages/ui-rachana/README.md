# Rachana UI variants

Prepared Rachana UI components, ModalDialog, native multiline form fields, the selected KoMandir color editor in a Rachana shell, a compact parameter tile and a focused swipe action. Existing names, props, interaction code and component styles are retained. The package catalog is the explicit exports list in package.json; the runnable catalog is in ../../demo.

```ts
import UiButton from "@karatala/ui/UiButton.svelte";
import UiNumberStepper from "@karatala/ui-rachana/UiNumberStepper.svelte";
import UiSelect from "@karatala/ui-rachana/UiSelect.svelte";
import "@karatala/ui-rachana/styles.css";
```

Svelte 5, @karatala/ui and @karatala/karatala-ts are peers: the application lists all three in its own dependencies, so it has only one copy of each. @karatala/karatala-ts/dom-input supplies the shared pointer helper. There is no Bun/native runtime or install hook. The consumer compiles source and supplies the existing theme roles. styles.css is an opt-in bundle of existing UI selectors/tokens in original cascade order; it does not import music layout, audio or application services. Retain existing application theme styles while reconnecting consumers, then remove duplicates as a separate style-owner change.

## Host boundary

UiIcon toolbars can pass `size` (20 to 64 pixels) and `iconSize` (12 to 48 pixels) to UiButton and UiSegmentedButton. Omit both for the original sizes. UiHelp also accepts an explicit icon path and the same optional sizes; its default question mark is unchanged.

UiSegmentedGroup accepts `appearance="plain"` for a toolbar without button or group backgrounds. Selected segments, hover and keyboard focus use the accent color. Omit the prop for the original filled segment appearance. Geometry, labels, disabled state and callbacks do not change.

Use `appearance="primary"` to join adjacent primary action and options buttons on one continuous outer surface. Pass the normal primary tone to the child buttons. Their actions, focus and sizing stay independent; internal corners do not create a notch between the two controls.

Call provideRachanaUiHost from host.ts in the application shell before mounting children. It accepts translate(text, values), an optional iconPathOptions(path) resolver and optional windowLayouts.read/save. Pass the application's existing translation function, icon geometry lookup and geometry owner. The default is plain English with parameter interpolation, ordinary 24x24 SVG geometry and no persisted window layout.

ModalDialog keeps measured, saved, dragged and resized rectangles in one logical visual-viewport workarea. Its common CSS minimum/maximum bounds use that same workarea, including root zoom, a fixed containing-block origin and 12 physical pixels of viewport gutter. Visual viewport resize/scroll refits the window so a phone keyboard cannot leave its footer outside the visible area. Portrait layout keys, optional host persistence, focus containment and content sizing retain their existing roles.

UiIcon still accepts path/src and preserves authored geometry supplied by the resolver. Only the eight MDI paths used internally by these controls are bundled in icons.ts; musical and feature icon catalogs stay with the application. MDI attribution and Apache-2.0 text are retained in MDI-LICENSE.txt. All original source comments/notices and GPL v3 text are retained.

## Form and slider extensions

UiCheckboxButton accepts optional visible text, which defaults to its accessible label; empty text keeps labelled selection cells compact. Its table appearance adapts the KoMandir CheckMark visual to Rachana tokens and UiButton focus behavior:12px square, conditional check/mixed dash and native checkbox semantics. UiTextArea extracts the native bound textarea and field styling from Rachana BeatTextEditor/dialogs.css. It forwards native attributes/events, supports a typed element reference and uses native rows (four by default). UiTextInput also accepts the native time type and optional `path` for a decorative leading icon. It keeps `bind:value`, `bind:input`, native attributes and events on the field. Supply an accessible name as usual; the icon has no action or accessible label. Omitting path retains the original unwrapped input.

UiPositionSlider and UiValueControl accept optional ongesturestart(initialValue), oncommit(finalValue) and ongesturecancel callbacks beside live onchange(value). A moving pointer emits one start, live values and one commit, including a return to the initial value with lifecycle callbacks. Untouched clicks do not start a gesture. Keyboard changes and double-click reset are atomic. Escape, pointer cancellation/capture loss, disabling, window blur and unmount cancel without a commit and release capture. The caller owns rollback of values already sent by onchange. UiPositionSlider keeps a local draft when oncommit is supplied; consumers without lifecycle callbacks retain the unchanged-commit guard. Omit resetValue to disable its reset. UiValueControl supports fractional step values anchored at min; step defaults to 1 in both controls. Recording, history and persistence remain application-owned.

UiValueControl accepts optional valueText for aria-valuetext and a noninteractive children snippet before the track in its non-dial presentation. Do not place buttons, fields or other interactive children inside its slider.

UiPositionSlider accepts optional `precision={{ label, formatValue, span: 30, coarseLabel, applyLabel, cancelLabel }}`. The span and formatting use caller units. Tap or drag for coarse navigation. Hold for 450ms, including after a coarse drag, to open one popup with full-range and fine rulers. Each ruler shows ticks, endpoints and the selected value. Moving a held pointer across the ruler rows changes scale without jumping. Full-range changes re-center the fine window. While the popup is open, release after adjusting a ruler to apply or release over Cancel to discard. On touch, release before adjusting a ruler to keep the popup open for separate ruler taps or drags, then use Apply or Cancel. Enter and Space open the popup from the keyboard and focus the fine ruler. Escape cancels. Optional captions use the host translation by default. The shared portal keeps the popup in the zoomed visual viewport with a finger gap and no document reflow. Precision owns the held pointer and suppresses native context menus, and the standard slider keeps its native path when precision is omitted. `position-precision.ts` exports its option type and bounded geometry.

Set `precision.openOnPress: true` to open both rulers as soon as the primary timeline is pressed. A tap with mouse or touch keeps the chosen position open for adjustment and Apply or Cancel. Drag the primary timeline to navigate across the full range and apply on release.

Set `precision.presentation: "overlay"` to show the panel over the primary timeline, with Cancel at the top, then the fine ruler and the full-range ruler. Use optional time rulers with rulerUnits: "seconds" and markers with id, time, optional end, label, color and optional icon path. Points and intervals appear in both windows, with details for the nearest labeled mark on the fine ruler. A tap on the primary timeline leaves the panel open for adjustment. Release a ruler tap or drag to commit the chosen position. Enter or Space commits a focused ruler draft, and Cancel or Escape discards it.

UiSwipeAction wraps a card snippet with configurable `leftActions` and `rightActions`. Names refer to the direction the finger moves. Each ordered array contains entries with `label`, SVG `path`, a `run()` callback and optional `tone` (default, primary or danger), `disabled` and `fullSwipe` flags. A short drag parks the card and exposes the buttons, each with a preferred width of 56px. A full swipe invokes the first action on release. If that entry is disabled or has `fullSwipe: false`, the shelf simply stays open. Swipe back, tap the card or press Escape on an action to close it. Tab reveals focused actions, and Enter or Space activates them. Dragging over child controls preserves their own gestures. Vertical drags preserve scrolling. The caller supplies the group's accessible `label` and owns action availability, errors, persistence and pending state.

Existing single-removal callers can pass `removeLabel`, `path` and `onremove` to configure the left gesture. The removal button also accepts Delete. An explicit `leftActions` array takes precedence, including an empty array.

UiParameterTile composes that same UiValueControl gesture owner with a small caption, formatted value and rounded 2 px accent bar. Its three rows fill the parent cell. Pass label, optional caption (defaults to label), valueText, min (defaults to 0), max, value, step (defaults to 1), resetValue, disabled and the same live/gesture callbacks. Label and value spans are noninteractive; native-unit entry, context actions and menus stay outside the tile. Colors use shared theme aliases with Rachana-role fallbacks. The visual reference is Karatala's CompactParameterControl; no JUCE code or engine behavior is copied.

## Common color editor and fields

UiColorPicker accepts value, label, class and onchange. It uses the KoMandir color core from the sibling ui-komandir package, with Rachana UiButton/UiMiniPopup and its existing overlay stack. No KoMandir document stylesheet is loaded. RGB/OKLCH edits stay in a draft; Apply publishes once and Cancel discards it. A changed or invalid draft keeps the editor open on Escape, outside click or trigger dismissal, with no question; Cancel or the close cross discards it. UiMiniPopup adds optional initialFocus, restoreFocus and onbeforeclose; returning false from onbeforeclose keeps it open. Pointer opening focuses the form; keyboard opening focuses Hex and returns to the trigger after closing.

Editable fields have no full outline or surrounding border. A reserved bottom line shows keyboard focus. Popup/window fields use a distinct local surface. Existing number, validation and commit behavior is retained.

UiColorPicker also accepts optional onpreview(value) and draggable. Preview reports valid draft edits and restores the opening value on Cancel or Discard; onchange still commits only on Apply. draggable defaults to false and enables pointer or keyboard movement through the tool row. Existing callers retain fixed placement and explicit Apply. See ../ui/README.md for movement details.

Optional colorSampler uses the same cancellable capability as KoMandir UiColorPicker. browserColorSampler from @karatala/ui/color-sampler.ts supplies the browser implementation. A sampled color changes the draft and optional preview; onchange still runs only on Apply. See the [sampling contract](../ui/README.md#optional-screen-color-sampling).

UiNumberStepper has one Tab stop at the value. Left/Right use step (default 1); Up/Down use largeStep (default step * 10). Both pointer buttons share the field surface. One bottom focus line covers the control. Existing bounds, normalization, delayed commit, form callbacks, drag and Escape handling remain. UiSwitch uses the standard 32 by 19 px track with a 15 px thumb and keeps its existing row hit area. Disabled UiButton states use reduced opacity in addition to the native disabled attribute.

## Rachana source refresh

UiSelect and KoMandir UiDropdown now share Rachana's field and compact menu-row presentation, with the outlined KoMandir chevron. UiComboButton uses this only for the combobox role. Selection events, gestures, keyboard navigation and overlays keep their original owners. Prepared control corners read the separate theme radius roles documented in ../ui-theme/README.md, with native fallbacks.

UiStepControl includes the existing horizontal/child composition, with vertical arrows unchanged by default. UiWheelButton passes mouse and keyboard context actions on its action-enabled trigger to the application command card. Touch-generated context actions and the open value popup keep their existing handling. Both component pages contain live examples. Exact refreshed source revisions are in ui-provenance.json.

UiContextMenu measures intrinsic content width before clamping its position, with visual-viewport, root-content and zoom bounds. Placement accounts for the fixed containing-block origin, including reserved scrollbar gutters. Opening at the right edge keeps action labels readable and inside the viewport. Calling openFromTrigger on the same active trigger closes the menu.

UiTooltip measures intrinsic content width within its existing caption/help limits and the visual viewport before positioning. It preserves eight physical pixels of viewport gutter and accounts for root zoom and the fixed containing-block origin. Delay, touch hold, help, shortcut controls and accessible descriptions retain their existing behavior.

## Source and status

See ../../docs/ui-provenance.json for every component path, source revision, hash and adaptation status. Source: karatala/Komprohit at 02e63ce9827dc1d267e1a13758901f83da87f72a. Helpers come from src/frontend/ui. UI styling is selected from src/themes/base.css imports in their original order; selectors and declarations are retained in styles/legacy.css. UI fragments that own notation, projects, MIDI or playback remain in Rachana.

- ✅ Extracted 32 Rachana-derived components and their local dependencies; added UiColorPicker over the common KoMandir core.
- ✅ Shared demo type/Svelte check and browser mounting completed; representative interactions recorded in ../../docs/UI_TRANSFER_STATUS.md.
- ✅ Rachana connected the package in 3acb95e7 with application host callbacks and package imports; Shravanam also uses prepared controls. Current consumer records are linked from ../../docs/UI_TRANSFER_STATUS.md.
- [ ] Native/device acceptance remains application-owned. Extraction, type checks and browser examples do not prove native integration.

UiButton also accepts width (20 to 640) independently of size for rectangular labelled actions. Existing buttons retain their default geometry when width is omitted.

Shared Rachana controls import the common UiButton directly. provideRachanaUiHost passes translation and authored path metadata to the common host. The old UiButton export is not the selected implementation and remains only until the applications change their imports.
