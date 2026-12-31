# Shared component guide

Owner: karatala-ts owns package contracts, reusable controls and the live catalog. Applications own product approval, commands, data, translation, persistence and platform policy. Rachana's [UI rules and approved catalog](https://github.com/karatala/Komprohit/blob/dev/UI_COMPONENT_LIBRARY_PLAN.md#rachana-ui-rules) and KoMandir's SHARED-UI-COMPARISON.md retain their existing decisions. This guide does not approve unresolved product layouts.

## Glow

User rule of 2026-12-31, for all applications. A glow is only a hover effect, and only of an interactive icon or text (a button, a toggle, a close cross) whose own block has no background. All other glows are mistakes.

| Element | Glow on hover |
| --- | --- |
| Icon button or text button without a background | Allowed |
| Sign or icon inside a field, such as minus and plus of UiNumberStepper | Allowed. The background belongs to the field, the sign has none and glows itself |
| Anything with a background: a filled button, a circle, a filled check mark, a chosen segment, a switch | Never. Its background gets lighter in the same color family |
| Segment of a group or pill | Never. The segment is a cell of the group background, so its cell gets lighter |
| Icon or text that does nothing when pressed | Never |
| Any element at rest, on, chosen or pressed | Never. Use color or background for a state |

- Ask whose background it is. The page, card, popup or field around an icon is not the background of the icon. The fill of its own block or segment cell is.
- Keyboard focus is the hover of a keyboard. An icon without a background can use the same glow for it; an element with a background shows a line.
- Hover shows exactly one mark: a glow or a lighter background, never both.
- A blurred shadow under a floating panel is depth, not a glow. The startup logo has its own requested glow.
- A chosen favorite (UiFavoriteButton) is a plain yellow star. It glows only on hover (user decision 2026-12-31).

## Choose an existing control

The complete prepared list is the explicit exports in [ui](../packages/ui/package.json), [ui-rachana](../packages/ui-rachana/package.json) and [ui-bootstrap](../packages/ui-bootstrap/README.md), with provenance and a live page for each component. Public Svelte controls use the Ui prefix in filenames, exports and component identifiers. Hotkey assignment uses UiHotkeyEditor; hints use UiHotkeyHint. Native HTML names stay unchanged. The generated [catalog](../demo/src/catalog.json) drives /guide, individual pages and family comparisons. Do not maintain a second handwritten full registry.

New features use a listed control and its existing props, size, spacing, icon scale and states. Do not copy its implementation into a feature. Plain layout markup may arrange controls. Shravanam has no approved local control variants; use the prepared Rachana/KoMandir packages there.

| Task | Start with | Keep explicit |
| --- | --- | --- |
| Action or icon action | @karatala/ui/UiButton.svelte (`variant="icon"` for icon-only) | Accessible label, disabled state, command callback |
| Boolean or mixed choice | UiCheckboxButton, UiSwitch; UiCheckButton, UiRowSweepHandle, UiSwitch | Mixed state, caption and application value |
| Bounded number | UiNumberStepper (KoMandir) or UiNumberStepper (Rachana) | One shared field: min/max/step, commit timing and suffix after the number inside the control |
| Text, search, time or multiline value | UiTextInput, UiTextArea, UiField | Form label, native attributes, draft and validation owner |
| Document, subtitle or script editor | KoMandir UiTextEditor | Plain strings, lazy local Monaco engine/worker/theme, draft history, validation and persistence owned by the host |
| Step, wheel or slider value | UiStepControl, UiValueControl, UiWheelButton, UiPositionSlider | Immediate/committed updates, reset and cancellation |
| Segment or page choice | UiSegmentedButton/Control/Group; UiSegmentedControl/UiTabSurface | Both variants are allowed. Preserve keyboard and repeat-selection contracts. |
| Dropdown or grid | UiSelect, UiComboButton, UiZoomSelect; UiDropdown | Value type, disabled options, pointer focus and unchanged-value behavior |
| Window or popup | UiModalDialog, UiMiniPopup; UiWindowDialog, UiMiniPopup, UiConfirmPopover | Modal/nonmodal focus, nested Escape, trigger return and optional application geometry |
| Context menu | UiContextMenu; UiContextMenu, UiContextSubmenu, UiContextAction | Application commands, one overlay stack and keyboard opening |
| Help and key hints | UiHelp, UiTooltip, UiKeycap, UiHotkeyHint; UiHelpButton, UiTooltip, UiKeycap, UiHotkeyHint | Automatic hint, explicit longer help and the correct shortcut save policy |
| Hotkey assignment | UiHotkeyEditor | Bindings, defaults, conflicts, translation and persistence owned by the application |
| Color or icon | KoMandir UiColorPicker; UiColorPicker for a Rachana host; UiIconPicker; UiIcon/UiIcon/UiSvgIcon | Commit/cancel, authored viewBox, catalog and cancellable loaders |
| Table or list | Existing data-table/menu-list/presentation CSS; UiDataTable, UiTableRow, UiColumnHeader, UiRowSweepHandle, UiPathLabel, UiFileDate | Selection, sorting, row commands, permissions and content remain application-owned |
| Loading, notice or emergency UI | UiLoading; UiMessageBar/UiNotification; ui-bootstrap | Lifecycle, reserved status space and recovery independent of Svelte when needed |

Other prepared layout, favorite, filter, resize and timeline controls remain listed on /guide. Compositions that depend on music, playback, file operations or editor state stay in their application until a concrete reusable boundary exists.

Use the KoMandir color editor for new color fields and replacements of native/system color pickers. UiColorPicker uses the same editor with the Rachana overlay shell. Both use a local draft and Apply/Cancel; applications own the committed value and persistence. Do not add another native color input.

## Segment controls

- UiSegmentedControl: one choice from a list of options. Give options, value and onchange; it draws the buttons itself and owns reselect (clearValue, returnOnReselect), grid columns, compact labels and swipe. Use it for a mode or a filter. Set flat for command-palette choices that must not rise or draw a lower edge on hover; selection and keyboard behavior stay the same.
- UiSegmentedButton: one segment button. Use it inside UiSegmentedGroup when the segments are different actions, not one value.
- UiSegmentedGroup: a container that joins any buttons, fields or controls into one segmented strip. Appearance default, plain (no fills) or primary (joined primary actions). gap sets the space between the parts in pixels; omit it for the joined default. split cuts the background between the parts with a 1 px gap.
- The three segment components are in @karatala/ui. UiSegmentedControl is a radio group with arrow, Home and End keys (arrowKeys, on by default) and scrolls sideways in a narrow place (scrollable, on by default). The ui-rachana names are thin wrappers: there the segments are toggle buttons, because Rachana and Shravanam use the arrow keys as editor shortcuts.
- UiSegmentedControl is not built on UiSegmentedGroup, because it adds the swipe action and grid layout to its own element. Both share the same .ui-segmented-control look.

## Selected control rules, 2026-11-29

- ✅ UiNumberStepper has one Tab stop at its value. Left/Right use step, which defaults to 1. Up/Down use largeStep, which defaults to step * 10. For example, step={0.5} and largeStep={5} give two explicit keyboard increments. Modifiers retain text navigation. Minus/plus remain pointer actions and use the field surface. One bottom focus line covers the whole control. Bounds, normalization, form events and commit timing retain their existing owners.
- ✅ UiSwitch uses the smaller KoMandir track as the standard: 32 by 19 px with a 15 px thumb. UiSwitch keeps its label, row hit area, callback and focus behavior.
- ✅ Both color editors have one compact tool row: eyedropper icon, swatch, short Hex input, spacer, standard RGB/OKLCH segments, spacer and close icon. The accessible popup name remains; there is no visible title. Close stays red and has the requested hover glow. The body has one bounded scroller; actions stay at the bottom.
- ✅ Apply commits once. Cancel discards without a question. Escape, outside click or closing through the trigger keeps the editor open, with no question, when the draft changed or contains invalid input. The close cross works like Cancel and restores the opening preview. Invalid input cannot be applied. With no edits, dismissal needs no question.
- ✅ Disabled controls keep native disabled behavior and a clear muted state. Component previews use the saved reviewed palette instead of the Rachana fallback gold accent. Palette trials remain in the demo; applications still own adoption.
- [ ] Review a full redesign of the close and checkbox buttons separately. The current fix does not approve a new shape or layout for them.
- [ ] Check the selected behavior in the native WebView and on touch devices after consumer connection.

Theme authoring can opt into UiColorPicker onPreview or UiColorPicker onpreview. Keep draft rendering separate from saved values: valid edits preview immediately, while explicit Cancel or Discard restores the opening color and Apply commits. Optional draggable tool rows support pointer and keyboard movement without changing default placement. The demo page /theme-tokens uses these mechanisms. Review trial colors and behavior before adopting them in a product.

Optional colorSampler adds a screen eyedropper through a cancellable host callback. Use the browserColorSampler helper at a browser boundary, or supply a native implementation through the same contract. Sampling updates the draft; cancellation keeps it and Apply still owns the commit. Unsupported hosts show a disabled action with guidance. See the [sampling contract](../packages/ui/README.md#optional-screen-color-sampling).

## Text and layout

- Hover rule (user decision 2026-12-22): every control that reacts to the pointer shows it. A control that does not move on hover must have another visible mark: a change of its surface color, or a glow when it has no surface. This includes selected segments, checked switches and the pressed half of a double button. Fields (text, multiline, number, select) have no hover mark (user decision 2026-12-22); they show keyboard focus only. Read-only and disabled controls have no hover mark.
- Editable fields have no full color outline or surrounding border. Use the reserved bottom line for keyboard focus and a distinct field surface in popups. UiIcon buttons without a background never have a border, outline or bottom focus line, including on hover, press and keyboard focus. Use icon glow for their hover and keyboard focus. Keep the functional focus indicators on filled buttons, sliders and color-wheel handles.
- Use short labels. Give icon-only buttons accessible action names. Put long explanations in Help.
- Errors say what failed, quote an invalid value when useful, give a valid example and explain recovery. Keep parser positions and diagnostic codes in developer logs.
- Never use a native number input (input type number) in shared packages, demos or applications. Use UiNumberStepper or UiNumberStepper. bun run check:demo runs scripts/check-number-inputs.ts and fails on a native number input outside UiNumberStepper.svelte.
- Numeric units follow the number inside the control, for example 75 % or 120 BPM. Avoid repeating the unit in the visible field label.
- UiIcon-only buttons and color swatches are square, with centered artwork. Caption buttons are at least as wide as their standard height. UiColorPicker tools use 26 px squares and 16 px icons in both variants.
- Keep window actions at the bottom. Fit nonstretching content; do not add empty card/window height. Use standard group, field and table spacing.
- Temporary messages use an overlay notification or reserved status area. They must not move toolbar, address, rows or content.
- Separate flat surfaces with space and color. Do not add decorative borders or shadows. Retain functional focus, active-item, drop-target, tab and separator indicators, and approved popup-shell treatment. Do not rewrite existing variant styles as part of new feature layout.

## Behavior and ownership

- Controls receive data and callbacks. Applications own commands, allowed values, storage, translation, capabilities and permissions. Imports must not start services or request permission.
- Keep one Svelte peer, a narrow host at every independent mount, and one document overlay/submenu stack. See [host connections](ui-connection.md).
- Set the standard UI font on the document root and let native form controls inherit it. A font set only on a feature wrapper does not reach menus portaled to body. Check the open menu's computed size, not only its trigger.
- Use the host's configured control/style variant. Both legacy stylesheets contain global selectors; color aliases do not isolate them. Comparisons use separate documents. Review a mixed application composition before connecting both full stylesheets.
- Preserve keyboard focus. Pointer use must not trap configured editor shortcuts on toolbar controls. Keep application shortcuts outside text fields, selects, sliders, application menus and open dialogs.
- Preserve validation, commit, cancel and repeat-selection behavior. KoMandir tooltip shortcut assignment saves on key release; a confirmed settings draft is separate. Color preview and Apply/Cancel also remain distinct.
- Abort caller-owned reads on close or input replacement. Keep stale-result guards and cleanup. A file reference is not a permission grant.
- Use real controls and callbacks in examples. Memory examples do not prove native/device behavior.

## Colors and themes

Use [semantic color roles](../packages/ui-theme/README.md) for new shared presentation. The optional CSS adapters read existing tokens. Applications own palettes, system mode, storage and meaningful content colors. Existing controls keep native role names.

Install the adapter on the document root so portals receive the same theme. Use a separate document or restate aliases for a subtree with local source overrides. Never feed an alias back into its own source token.

Accent, focus and selection are separate tokens with the same names in every theme. Both UiDropdown variants use their native field surface and the shared Rachana presentation, with KoMandir's outlined chevron. Their behavior remains separate. /theme-matrix shows every theme. Notation, playback, track, file-status and syntax colors stay with their applications. Dimensions, opacity and focus policy are not color roles.

A hover keeps the color family of a fill: an accent button gets lighter accent and a segment on a colored group gets a lighter group color, never neutral gray. A filled part that is the whole visible body of a control, such as a bare check mark, is a surface too: it gets lighter and does not glow (user rule 2026-12-31). A button with a background never glows on hover or while pressed: no outer box-shadow blur, no drop-shadow or text-shadow on its icon or text. Hover changes only the background or text color. Only a button without a surface (ghost icon, text toggle, close cross) may glow. If an application gives a ghost button a fill (for example a chosen tool), it also turns its glow off (filter: none). Hover always shows exactly one mark, a surface change or a glow, never both, in every theme (user rule 2026-12-28): a close cross without a surface glows; a close button with a surface (a text or filled close) gets a lighter surface and no glow. Two rules can add up: a fill from one rule and an icon glow from another, so check the computed hover state of each button kind in each theme, not only single rules. `tools/check-hover-styles.ts` reports a hover or pressed glow in a rule that sets a background or names a button kind with a surface; a requested exception has a `/* glow-allowed: reason */` comment before its selector (user rule 2026-12-28, all projects).

Corner radii are separate theme settings. Use the documented --karatala-radius-control, -field, -popup, -menu, -option and -mark roles; keep Rachana and KoMandir sizes distinct. Do not add a new feature radius when a prepared control reads the theme setting. Joined edges and functional circles keep their shape. See the [corner settings](../packages/ui-theme/README.md#corner-settings).

## Extend a control

1. Check its live page, props and consumers. Choose another prepared control when it already does the job.
2. Propose a small extension with an unchanged default, or a focused component when behavior conflicts. Do not create a universal control with many flags.
3. Record source/adaptation, public export and ownership. Add a real memory example and refresh the catalog.
4. When checks are authorized, verify changed behavior, focus, disabled/mixed states, commit/cancel and dynamic colors. Run relevant type checks. Record source, connection and device verification separately.
5. Deliver the shared commit before pinning consumers. Replace callers, then archive superseded copies. Keep unrelated changes out of commits. Never push automatically.
