# Private rendering adapters

## Purpose

- Share the existing KoMandir picker and control behavior without importing the document-wide controls stylesheet into another variant.

## Ownership

- Button and SegmentedControl supply the native element and keyboard behavior used by their public wrappers and ColorPickerCore.
- ColorPickerCore owns the original KoMandir color draft, canvas, RGB/OKLCH controls and Apply/Cancel. Its required trigger/popup snippets adapt the host shell; it is not a standalone catalog control.
- DropdownChevron supplies the bundled KoMandir outlined chevron to both select implementations. It has no host, document stylesheet or standalone catalog page.
- popup-drag.ts owns optional heading movement with pointer capture, keyboard arrows, zoom conversion and viewport bounds. It does not own popup placement, persistence or dismissal. Wrappers select it explicitly; cleanup releases capture, observers and listeners.

## Local Contracts

- Import no application source or controls.css here. Public wrappers retain their existing style entry; picker styles are confined to the picker form.
- Keep one picker state implementation. Preserve model selection across openings, reset the draft from the committed value, and publish onChange only on Apply. Optional onPreview reports valid draft colors and restores the captured opening value on Cancel or Discard; incoming preview values must not reset the draft.
- ColorPickerCore accepts an optional ColorSampler capability, not a browser or native import. Abort sampling on close or destroy, ignore stale results, preserve the draft on cancellation and show errors in the reserved help area. Expose busy to the popup shell before starting the host action.
- Color tools use square 26 px icon buttons and swatches, with centered 16 px artwork. Caption buttons have at least the same minimum width as their standard height. Both public wrappers share this geometry.
- Pointer opening starts at the form without scrolling to Hex. Keyboard opening can focus Hex. Keep the compact tool row and actions outside the one body scroller. The tool row owns the optional drag handle. Use the standard segmented control for RGB/OKLCH. Keep the accessible name without a visible title, and use a red close icon with hover glow. Changed or invalid drafts require Apply / Discard / Keep editing before implicit dismissal. The question overlays the editor without resizing it, makes it inert and keeps Tab inside the question. Escape keeps editing; invalid input cannot be applied.

## Verification

- Check both public picker wrappers, cancellation, invalid Hex, RGB/OKLCH keys, nested Escape and pointer/keyboard focus through their live examples.
