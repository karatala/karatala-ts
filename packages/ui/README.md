# KoMandir UI variants

All 31 public controls from KoMandir's src/web/ui with their props, interaction code, styles and local helper closure, plus the standalone UiTextEditor derived from ContentViewer. UiIconPicker takes its catalog and loading operations from icon-picker-host.ts.

```ts
import UiCheckButton from "@karatala/ui/UiCheckButton.svelte";
import UiColorPicker from "@karatala/ui/UiColorPicker.svelte";
import UiWindowDialog from "@karatala/ui/UiWindowDialog.svelte";
```

Svelte 5 is the required peer runtime. UiTextEditor also uses the optional Monaco peer supplied by its host; other controls do not import Monaco. Colors come only from the --karatala-color-* roles of @karatala/ui-theme (the host loads komandir.css or defines the roles). Controls that Rachana wraps (UiSwitch, UiNumberStepper, UiResizeHandle, UiHotkeyEditor) read the Rachana --ui-* token first. Sizes and fonts keep the --ui-* settings. Imported controls.css retains its original global field selectors; use the source application's theme adapter when reconnecting it. There are no install/build hooks, requests on import or native dependencies.

## Common color editor

UiColorPicker retains its public props, RGB/OKLCH logic and explicit Apply/Cancel. Its private state/rendering core is also used by Rachana UiColorPicker through the explicit color-picker-core.svelte helper export. That helper requires trigger/popup snippets and is not a standalone approved control. UiButton is one public renderer used directly by both variants and by the picker. It imports only button.css, without document-wide field rules. The public UiSegmentedControl keeps the picker keyboard behavior. The color popup has one bounded body scroller, with the compact tool row and actions outside it. The row contains eyedropper, swatch, Hex, standard RGB/OKLCH segments and a red close icon with hover glow. Its accessible name stays on the popup without a visible title. A changed or invalid draft keeps the editor open on Escape, outside click or trigger dismissal, with no question; Cancel or the close cross discards it. Cancel and Discard restore the opening color; Apply commits once. Escape in the question keeps editing. UiMiniPopup showHeader=false supports this focused header replacement; its title still supplies the accessible name. Returning false from UiMiniPopup onClose vetoes dismissal. Editable fields use a bottom focus line and popup/window fields use a distinct local surface.

## Shared select presentation

UiDropdown uses the selected Rachana field and compact menu-row presentation from select-presentation.css. Rachana UiSelect is a thin wrapper of it. UiDropdown does not load controls.css: an application that needs the common field and button classes imports @karatala/ui/controls.css itself. Prepared control corners read --karatala-radius-* with native fallbacks; ../ui-theme/README.md lists the separate presets. The chevron is fixed bundled geometry, while other UiIcon controls keep the host icon service.

## Optional color preview and movement

UiColorPicker accepts optional onPreview(value) and draggable. onPreview receives valid draft colors immediately. Cancel and Discard report the color captured at opening; Apply still calls onChange once. Keep preview state separate from persisted application data. Without onPreview, the original explicit Apply behavior remains. draggable defaults to false. When enabled, drag the popup tool row or focus it and use arrows for 10 px steps, with Shift for 1 px. Movement respects the visual viewport and root zoom; it is not persisted. UiMiniPopup exposes the same optional draggable setting.

## Optional screen color sampling

Pass colorSampler to enable the Eyedropper icon. Its sample(signal) callback returns a Hex color, or null for cancellation. The picker aborts it on close, keeps the popup open while sampling and reports invalid or failed results in its reserved help area. A selected color updates the draft and optional preview; Apply still owns the commit. Omit sample and supply unavailableReason to show a disabled action with guidance. Without colorSampler the icon stays disabled with guidance.

```svelte
<script lang="ts">
  import UiColorPicker from "@karatala/ui/UiColorPicker.svelte";
  import { browserColorSampler } from "@karatala/ui/color-sampler.ts";
  const colorSampler = browserColorSampler();
  let color = $state("#ffcc00");
</script>
<UiColorPicker label="Accent" value={color} {colorSampler} onChange={value => color = value} />
```

Create browserColorSampler at the browser boundary. It uses the browser's [EyeDropper API](https://developer.mozilla.org/en-US/docs/Web/API/EyeDropper/open) only from the user's action and supplies an unavailable reason when the browser has no implementation. Native hosts can supply the same small contract without browser or platform imports in the picker.

## Host boundary

provideKomandirUiHost in host.ts accepts the application's existing message formatter, icon lookup/theme/file-reference functions, command-icon URL provider and window-state load/save callbacks. It stores callbacks in Svelte context per shell. The copied UiIcon renderer retains its mask/SVG/native-image layers, error paths, size and authored viewBox behavior. The copied UiWindowDialog retains its optional stateKey branch and lifecycle. Only the service imports are replaced by host callbacks.

Defaults provide bundled semantic icons and English parameter interpolation. File/command icons, theme loading and persisted geometry require the corresponding host callbacks. Unconfigured required capabilities report an explicit error. Omit stateKey for a memory-only window. The demo uses these memory-only defaults and performs no application requests. Bundled artwork and attribution are recorded in builtin-icons.json and ICON-LICENSES.md.

UiTooltip/UiHotkeyHint use the existing key capture/signature/format functions in shortcut-codec.ts. Command IDs are strings supplied by the consumer, with binding/default maps and validate/onAssign callbacks. The source recorder still assigns on key release; this is not a new universal shortcut policy. Product command catalogs and conflict scopes remain in the application.

Supply a bindings and defaults array for every ID in commands, including empty arrays for unassigned commands. This retains the source catalog contract and supports consumers with noUncheckedIndexedAccess enabled.

UiIconPicker requires provideIconPickerHost from icon-picker-host.ts in addition to the icon-rendering host. Its contract supplies choices, allowed-value validation, error guidance, search translation, active theme, revision cache and three cancellable loading paths: installed themes, file resources and cached icons. The component keeps original batching, debounce, alias grouping, keyboard grid navigation and commit/cancel behavior. See ../../docs/ui-connection.md for source mappings and connection order. The memory example never reads an executable or application cache.

## Integration and status

### Text editor

`UiTextEditor.svelte` is the focused standalone editor derived from KoMandir `ContentViewer.svelte` and its lazy Monaco runtime. The host passes `loadEngine(): Promise<typeof Monaco>`, a bundled editor worker, language registrations and a theme. The shared component creates/disposes its model and editor together, loads only after it has visible geometry, and emits plain text through `oninput`. It never loads files, parses HTML, fetches language schemas or starts native tools. `fill` uses the host work area; `rows` sizes a short field and a one-row field can grow with wrapped text. Optional `maxLength` rejects an oversized edit through the editor's Undo and `onerror`. The KoMandir read-only viewer behavior is extended with controlled editing and caller-owned validation/history. Monaco 0.56 is a peer dependency; applications bundle its worker, styles, font and notices offline.

The component instance exposes `applyEdit(transform)`. The transform receives the current plain model text and `{start, end}` selection offsets, then returns `{start, end, text, selectionStart, selectionEnd}`. The first range is replaced with `text`; selection offsets refer to the resulting document. Offsets exclude an optional BOM, which the model retains. This synchronous operation acts on that editor only, emits its normal input callback, adds a native undo boundary and restores focus/selection. It returns false for unavailable/read-only/disabled editors, invalid ranges or an oversized edit. `focus()` returns focus to an available non-disabled editor without editing its text or selection. Hosts build formatting controls from their prepared buttons and retain application history; this editor does not execute Markdown or HTML. Map `editorGutter.background` and `editorOverviewRuler.background` to the editor surface in a custom Monaco theme so the model has no contrasting side strips.

Portal and Popover are private (src/internal) and Dialog was removed: use UiMiniPopup, UiConfirmPopover, UiContextMenu or UiWindowDialog. portal.ts and overlay-focus.ts keep one overlay stack per document. Table selection/commands, path authorization and persisted window policy stay with callers. See ../../docs/ui-provenance.json for every source path/hash and ../../docs/UI_TRANSFER_STATUS.md for checks. Source revision: ffb699e5b5d31007932ebe912dc5e20d3d77cad4 in the KoMandir Bun utilities repository.

- ✅ Extracted all 35 components and local CSS/helpers with host boundaries for translations, icons, window storage and picker loading.
- ✅ Shared demo type/Svelte check, all preview mounts and representative actions completed.
- ✅ KoMandir connects all 35 controls through the package with its application host callbacks. Its SHARED-REPOSITORY-REVIEW.md owns current pins and acceptance.
- ✅ UiIconPicker transferred with its source styles and cancellable host callbacks; memory browser checks passed.
- [ ] Native/device acceptance remains application-owned. Current consumer records are linked from ../../docs/UI_TRANSFER_STATUS.md.

## Common button

Import UiButton from @karatala/ui/UiButton.svelte directly. The default control is 26 px high. variant="icon" gives a square control; filled={false} removes its surface. size, width and iconSize preserve larger playback and swipe actions. text or children supplies the caption; label supplies the accessible name. path and iconUrl use the common UiIcon renderer, with optional authored path metadata from the host. Native attributes, form type and typed event handlers are forwarded. Keyboard activation retains focus; pointer release uses the shared focus helper. A custom composite can select variant="unstyled" and own its full presentation.

The shared demos and Rachana controls already use this renderer. The old UiButton export remains only until application imports can move to a published shared version; no new compatibility wrapper is added.

`UiControlSurface.svelte` draws the on-screen picture of a hardware control surface. The host builds `screen` with `buildControlSurfaceScreen(surface, runtime.view())` from `@karatala/karatala-ts/control-surface` and sends the callbacks `onpress`, `onturn`, `onvalue` and `ontouch` to the same runtime, so the picture works with and without the device. `translate` is optional. Give the parent element a width and a height.
