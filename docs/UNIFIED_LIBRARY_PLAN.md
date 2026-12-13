# Unified UI library plan

Goal: one shared component library for KoMandir, Rachana, Shravanam and later applications. A theme changes only global colors, corner radius and, in some places, font weight. Every theme is available to every application.

Source of the decisions: `docs/ui-decisions.json` (78 answers by the user, read on 2026-12-13). Do not ask the user to repeat them. Notes in the user's words are quoted in short form.

## Stage 1 - common package and theme tokens

- [ ] Create one package `@karatala/ui`. Start from `ui-komandir`, because most "shared" and "komandir" answers point there. The rename is done together with stage 6: the KoMandir application has about 800 imports of `@karatala/ui-komandir` and installs the package as a file snapshot, so a new package name before the consumer move would break it. Until then the merges land in `ui-komandir`.
- [ ] One set of CSS variable names for all themes (C05: "keep each theme's own colors, but use common variable names"). The names exist already: `--karatala-color-*` and `--karatala-radius-*` in `packages/ui-theme`. Today they are one-way aliases from the app tokens. Turn the direction around: components read only `--karatala-*`, and each theme preset sets them. Inventory on 2026-12-13: KoMandir components read 81 different variables (mostly `--theme-workbench-*`), Rachana components read 152 (mostly `--ui-*`). Add a font-weight role.
- ✅ KoMandir components read the old token first and the `--karatala-color-*` role as fallback (112 reads, 2026-12-13). The old token comes first because the demo and the applications override old tokens on subtrees (popup fields, plain segments). New roles `surface` and `edge` added.
- ✅ Rachana components: the same fallback for 140 reads of the mapped `--ui-*` tokens (2026-12-13). Token definitions keep plain reads, so there is no variable cycle. Rachana-only tokens (segments, glow, chrome sizes) have no common role yet.
- [ ] Common roles for the Rachana-only tokens that both variants need (segment fills, glow).
- [ ] Applications define the `--karatala-*` roles instead of their own tokens; then remove the old fallbacks.
- [ ] Theme presets: Rachana, Shravanam, KoMandir, Dark, Light, with color, radius and font-weight values. Move them from the demo trial (`theme-review.css`, `theme-presets.json`) into the package after the user approves the trial look.
- [ ] Move the approved button rules (rise with edge, glow for buttons without surface, flat buttons, one text color for all enabled buttons) from the demo trial into the package.

## Stage 2 - components to merge (answer "merge")

- [ ] Button: one button. The two large Rachana buttons: find where they are used, then keep them as a size option or drop them.
- [ ] CheckButton: Rachana base with the KoMandir style as an option. Check line width between the two. Equal gap on 3 sides of the mark as in Rachana. Mark size as `dense` option. Full width as option. Icon-only variant is square. In tables: no second outer background, a contrast check mark.
- [ ] Switch: a middle style between the two. Remove the uneven grey Rachana track. Text label optional.
- [ ] MiniPopup: KoMandir focus by default, everything else from Rachana (close on the same button that opened it). Title and close button inside as an option. No bottom close button by default.
- [ ] ColorPicker: one picker; the differences are only theme colors and radius (C07: KoMandir behavior).
- [ ] SegmentedControl, SegmentedButton, SegmentedGroup: explain the difference in the guide; make SegmentedGroup the base with a controlled gap if the code allows it.
- [ ] ContextMenu, ContextAction, ContextSubmenu, TabSurface: look and behave exactly as in KoMandir.
- [ ] HelpButton: Rachana behavior, KoMandir icon, no background preferred.
- [ ] Keycap and ShortcutHint: animation on recording (check that it still exists), larger font as option, press animation for all buttons with a surface.
- [ ] Tooltip: also open on right click without flicker, and on long hold on mobile. The long hold must not cancel a button's own hold action (for example stop on the Rachana step back button).
- [ ] Icon: one component with all features, some as options.
- [ ] Shortcut editor (C06): Rachana look. No shortcut: show a keycap "+ hotkey". With shortcuts: a pencil icon on the right turns on edit mode, which shows a "+" keycap and a reset icon, and a cross after each shortcut. Confirmation as in KoMandir, without a separate button. Check where the red key double-press animation went.

## Stage 3 - components to fix (answer "edit")

- [ ] WindowTitleBar: button styles, optional header buttons such as help, title position. Rachana has many window popups with complex headers.
- [ ] Field, TextInput, TextArea: one input with label above, label on the left or no label. Find what the other applications use for the same job.
- [ ] FloatingToolbar: center the icons; right click shows a tooltip with a free description, like the Rachana palette buttons.
- [ ] Loading: color and animation options; check other projects for similar indicators.
- [ ] ResizeHandle: take the Rachana one, polish look and behavior in KoMandir (between panels and the sidebar). Add the short rounded line in the middle as a separate component (Rachana sidebar top and bottom panels).
- [ ] Notification: fix the vertical text alignment.
- [ ] SwipeAction: compare with the Shravanam swipe and merge.
- [ ] FavoriteButton: the off state is not visible on this background; no hover background.
- [ ] SplitButton: it is a visual variant of a segmented button; decide to keep or fold into SegmentedGroup.
- [ ] CheckMark: confirm it is the mark used in CheckButton and in tables; keep it internal if so.
- [ ] ComboButton: menu orientation option (vertical, horizontal, grid with rows and columns), fix look and colors, inactive items without background.
- [ ] StepControl: horizontal mode with the value in the middle, optional text label, equal button sizes.
- [ ] PositionSlider and StepControl: the focus line rules for Tab focus apply also to ordinary use.
- [ ] ValueControl: the example is empty; find where it is used in the original.
- [ ] ZoomSelect: remove the background of inactive preset buttons.
- [ ] ColumnHeader: the separator and the hover background cover the text of the next column.
- [ ] FileDate, PathLabel: keep shared if more than one application can use them (KoMandir uses FileDate in about 7 files and PathLabel in about 15).

## Stage 4 - components to remove (answer "drop")

For each one, first show the user where it is used and what replaces it. Remove only after that.

- [ ] Dialog: no direct import found in KoMandir `src`; check indirect use.
- [ ] Popover: 1 use in KoMandir (`FileManagerJump`); replace with MiniPopup.
- [ ] Portal: no direct import in KoMandir `src`; it is used inside the package overlays.
- [ ] MessageBar: about 29 uses in KoMandir; propose the replacement (Notification or the reserved status area).
- [ ] TextEditor: compare with the Shravanam code editor and the KoMandir formatted code viewer; they may be different tools.
- [ ] IconButton: Button with an icon does the same; about 21 KoMandir files still import it.
- [ ] PickerFilter: no use found; its check button has the star icon on the wrong side.
- [ ] TimelineMarkerName: replace with MiniPopup.

## Stage 5 - kept as they are

- [ ] Shared already, no change: ConfirmPopover, WheelButton, IconPicker (better popup than the Rachana track icon picker), SvgIcon, NumberStepper, DataTable, TableRow, RowSweepHandle (used in KoMandir comparison rows and settings lists), StartupScreen.
- [ ] ParameterTile: shared, make it much more compact.
- [ ] Both kept: WindowDialog.
- [ ] KoMandir version: Dropdown, ColorPicker behavior (C07), table behavior (C05).
- [ ] Local to its application: TimelineFlag.
- [ ] Progress bar from Shravanam: the coarse and fine scrubbing with cancel is already the shared `UiPositionSlider`; it moves into `@karatala/ui` with stage 1.

## Stage 6 - consumers

- [ ] Move KoMandir, Rachana and Shravanam imports to `@karatala/ui`, one application at a time, with the user's delivery decision for each pin.
- [ ] Replace the 29 native number inputs in KoMandir with NumberStepper.
