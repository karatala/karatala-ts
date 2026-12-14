# Unified UI library plan

Goal: one shared component library for KoMandir, Rachana, Shravanam and later applications. A theme changes only global colors, corner radius and, in some places, font weight. Every theme is available to every application.

Source of the decisions: `docs/ui-decisions.json` (78 answers by the user, read on 2026-12-13). Do not ask the user to repeat them. Notes in the user's words are quoted in short form.

## Stage 1 - common package and theme tokens

- ✅ Create one package `@karatala/ui` (renamed from ui-komandir on 2026-12-14). Start from `ui-komandir`, because most "shared" and "komandir" answers point there. The rename is done together with stage 6: the KoMandir application has about 800 imports of `@karatala/ui` and installs the package as a file snapshot, so a new package name before the consumer move would break it. Until then the merges land in `ui-komandir`.
- [ ] One set of CSS variable names for all themes (C05: "keep each theme's own colors, but use common variable names"). The names exist already: `--karatala-color-*` and `--karatala-radius-*` in `packages/ui-theme`. Today they are one-way aliases from the app tokens. Turn the direction around: components read only `--karatala-*`, and each theme preset sets them. Inventory on 2026-12-13: KoMandir components read 81 different variables (mostly `--theme-workbench-*`), Rachana components read 152 (mostly `--ui-*`). Add a font-weight role.
- ✅ KoMandir components read the old token first and the `--karatala-color-*` role as fallback (112 reads, 2026-12-13). The old token comes first because the demo and the applications override old tokens on subtrees (popup fields, plain segments). New roles `surface` and `edge` added.
- ✅ Rachana components: the same fallback for 140 reads of the mapped `--ui-*` tokens (2026-12-13). Token definitions keep plain reads, so there is no variable cycle. Rachana-only tokens (segments, glow, chrome sizes) have no common role yet.
- ✅ Common roles for the Rachana-only tokens (2026-12-14): --karatala-color-segment, -segment-hover, -segment-active, -segment-active-hover and --karatala-glow-strength, defined in rachana.css and komandir.css. Rachana components read them as fallback in 41 places, like the other mapped tokens. Font weight roles --karatala-font-weight-normal (400) and -strong (600) added.
- [ ] Applications define the `--karatala-*` roles instead of their own tokens; then remove the old fallbacks.
- ✅ Theme presets (user approved 2026-12-14): moved to `@karatala/ui-theme/presets.json` (the demo editor reads it) and `presets.css` (data-karatala-preset sets accent, button roles and radii). Field, popup and panel colors are in presets.css too (background, text, field, field-text, popup, popup-text). [ ] Font weight per preset, if the user wants different weights.
- ✅ Move the approved button rules (rise with edge, glow for buttons without surface, flat buttons, one text color for all enabled buttons) from the demo trial into the package (2026-12-14). The colors are now `@karatala/ui-theme/buttons.css` (opt-in with data-karatala-buttons, roles --karatala-button-*); the rise and the glow were already in the components. The demo maps its theme editor to these roles; computed colors on the button pages are unchanged. [ ] Applications set data-karatala-buttons and import the file in stage 6.
- [ ] Remove the demo trial rules (found 2026-12-14). ✅ Focus part done 2026-12-14: the focus rules are in the package components and focus-review.css is gone. demo/src/focus-review.css (keyboard focus experiment from 2026-12-12/13) changes every button, field, switch, slider and stepper on the theme pages, so the demo differs from the applications and needs exceptions such as the context menu rows. Move the approved focus behavior into the package components, then delete the file. Keep in theme-review.css only the theme editor role mapping; its component color overrides go away when applications set the --karatala-* roles.

## Stage 2 - components to merge (answer "merge")

- ✅ Button (2026-12-14): the two large Rachana buttons were only demo examples of the UiButton size, width and iconSize options (32 px close, 40 px rectangular action). They are not separate buttons. Shravanam uses these sizes: Player back and forward (32 px), RecordingCard and LibraryAddPopup round primary buttons (36 px), and UiSwipeAction actions (44 px). Keep size as an option of the one button.
- ✅ CheckButton (done earlier, see ui-rachana AGENTS): equal gap on 3 sides, dense 16 px mark, fill option, square icon-only, table cell without outer surface and with a contrast mark, shared check line. KoMandir CheckButton uses the same gap, line and accent colors. Left: one component after the rename.
- ✅ Switch: one middle style (2026-12-13). Both use the same grey track (muted 40% over control), the same hover, and the track rises with an edge on Tab focus instead of a ring. Text is optional in both (UiSwitch text="", Switch compact). ✅ One component (2026-12-14): UiSwitch wraps the @karatala/ui Switch, which has an optional text prop.
- ✅ MiniPopup: UiMiniPopup is the base (2026-12-13). It has the KoMandir focus rule (first field focused and selected on every opening), closes on the same trigger, and has an optional title header with a close cross. No bottom close button. [ ] Replace KoMandir MiniPopup with it in stage 6.
- ✅ ColorPicker: one core for both (2026-12-13). Checked in the browser: same size (320 px), same layout and the same first focus (Hex field). The last behavior difference is fixed: the Rachana popup now stays open during color sampling (pending), as in KoMandir. Only theme colors and radius differ.
- ✅ SegmentedControl, SegmentedButton, SegmentedGroup (2026-12-13): the guide explains each one (docs/UI_GUIDE.md, Segment controls). UiSegmentedGroup has a gap option. It cannot be the base of UiSegmentedControl without moving the swipe action and grid onto it; that is left as it is.
- ✅ ContextMenu look (2026-12-13): UiContextMenu rows, spacing, hover, keyboard row, disabled and danger rows match KoMandir.
- ✅ ContextMenu features (2026-12-14): UiContextMenu keeps its Rachana gestures and now opens the KoMandir ContextMenu, so it has headings, separators and submenus too (action types { heading }, { separator: true }, { label, children }). [ ] Compact action rows (ContextAction) are not in the Rachana action list yet; add them when an application needs them.
- ✅ TabSurface (2026-12-14): the KoMandir TabSurface is the shared one (2 KoMandir uses). Rachana has none, nothing to merge.
- ✅ HelpButton (done earlier): UiHelp shows the KoMandir circled i with no surface.
- ✅ Keycap (done earlier): one key shape, pulsing recording animation, large option. [ ] Check the press animation for all buttons with a surface and ShortcutHint.
- ✅ Tooltip (done earlier): right click pins it without flicker, long touch hold shows it and keeps the button's own hold action.
- ✅ Icon (done earlier): one renderer with theme, file and application icons, plus path and src options.
- ✅ Shortcut editor (C06, 2026-12-13): new UiShortcutEditor. The red key double-press animation is UiKeycap pulsing; it shows during recording. Stage 6: moved to @karatala/ui as ShortcutEditor (UiShortcutEditor wraps it); ✅ KoMandir settings use it (2026-12-14). Removing the last shortcut keeps edit mode. [ ] Rachana settings. Original task: Rachana look. No shortcut: show a keycap "+ hotkey". With shortcuts: a pencil icon on the right turns on edit mode, which shows a "+" keycap and a reset icon, and a cross after each shortcut. Confirmation as in KoMandir, without a separate button. Check where the red key double-press animation went.

## Stage 3 - components to fix (answer "edit")

- ✅ WindowTitleBar (2026-12-14): one header layout in WindowTitleBar and ModalDialog (start buttons, title, end buttons, close last), titleAlign start or center, red close cross without surface, header icon buttons without surface that glow on hover. ✅ KoMandir window close buttons use onclose (2026-12-14).
- ✅ Field (answered earlier): UiField has label left, label above and no visible label. [ ] TextInput, TextArea: compare with what the other applications use.
- ✅ FloatingToolbar (done earlier): centered icons, right click shows the detailed help.
- ✅ Loading (done earlier): size, inline, tone and kind options. ✅ 2026-12-14: moved to ui-komandir as Loading.svelte; UiLoading is now a thin Rachana wrapper. ✅ KoMandir tree and scan spinners use <Loading size={12} inline /> (2026-12-14).
- ✅ ResizeHandle grip (done earlier): short rounded line centered on the handle. ✅ 2026-12-14: moved to ui-komandir as ResizeHandle.svelte with a zero-specificity base look (6 px, resize cursor, accent on hover and focus); UiResizeHandle is now a thin Rachana wrapper. ✅ KoMandir sidebar and panel splitters use ResizeHandle (2026-12-14): the panels resize only by the grip in the middle of the toolbar between them.
- ✅ Notification: vertical text alignment was fixed in 7566899 (2026-12-12). Checked 2026-12-14: the text and the Undo caption have the same top, bottom and center. Added tone (neutral, info, success, warning, danger), one stack for several notifications, first line centered on the buttons in multi-line text, and a demo with five notifications. Groups as card stacks, Show all and Collapse, Close all with confirmation in the header, swipe left to close, closing animation, optional timeout.
- ✅ SwipeAction (2026-12-14): already one component. Shravanam uses the shared UiSwipeAction in RecordingCard and PlaybackQueueSheet; its card-swipes.ts only chooses which actions each swipe direction has, and CardSwipeSettings lets the user set them.
- ✅ FavoriteButton (2026-12-14): no hover background (54187aa). The off star shows as an outline when its row is hovered, focused or selected (d72800a). Hover now keeps the yellow star color and adds a yellow glow instead of turning blue.
- ✅ SplitButton (2026-12-14, user: keep the name, use the segmented look): kept as its own component for the action button with a menu arrow (5 uses in the KoMandir FileManagerToolbar). It already uses the segmented group container (.ui-segmented), the same joined look as SegmentedControl, so no code change was needed. [ ] In stage 6 the merged SegmentedGroup becomes this container.
- ✅ CheckMark (2026-12-14): confirmed. It is the mark inside CheckButton and inside RowSweepHandle (the table row check), and it uses the same stroked check as UiCheckboxButton. The only other user is the KoMandir review page src/ui-review/Playground.svelte. ✅ 2026-12-14: that page uses RowSweepHandle for its row mark, and CheckMark moved to packages/ui/src/internal (no longer exported, no own demo page).
- ✅ ComboButton (2026-12-14): columns and rows options for the grid menu (one row, one column or a fixed grid), list menu kept, inactive grid items without background. [ ] Look and colors: wait for the user's notes after the review.
- ✅ StepControl: horizontal arrow mode has decrease left, the value (caption) in the middle in the normal font, increase right, with left and right arrows; the whole control is the vertical one turned sideways: 59 x 32 px, buttons 28 x 32 px, the value over the middle (2026-12-13). Vertical mode is unchanged.
- ✅ PositionSlider and StepControl: the Tab focus marks are now in the components and also show during ordinary use (2026-12-13). The slider thumb rises with an edge on focus, hover and hold; the step group shows one bottom line while a button has focus or is pressed.
- ✅ ValueControl (2026-12-14): Rachana uses it in TrackMixer (track volume and pan dials, focus attenuation dial, master volume slider) and in FxMacroControl. The example was empty because its slider and dial sizes were only in the Rachana application stylesheet (themes/layout.css). They are now copied into the package.
- ✅ ZoomSelect: inactive preset buttons have no background (2026-12-13).
- ✅ ColumnHeader: the resize line is 2 px on the column edge and no longer covers the next column (2026-12-13).
- ✅ FileDate, PathLabel (2026-12-14): kept shared in ui-komandir, no code change. Keep shared if more than one application can use them (KoMandir uses FileDate in about 7 files and PathLabel in about 15).

## Stage 4 - components to remove (answer "drop")

For each one, first show the user where it is used and what replaces it. Remove only after that.

- ✅ Dialog: removed on 2026-12-12, no application used it.
- ✅ Popover (2026-12-14): already done. The application no longer imports it (quick jump uses MiniPopup since f38714c4). Popover stays internal in `src/internal/` as the base of MiniPopup, ContextMenu, ConfirmPopover and Tooltip. Was: 1 use in KoMandir (`FileManagerJump`); replace with MiniPopup.
- ✅ Portal (2026-12-14): no application imports it. It stays an inner helper of the package overlays.
- ✅ MessageBar (user approved 2026-12-14): it is only a text line with role alert or status (29 KoMandir files, mostly form and dialog errors). Proposal: keep it as the fixed reserved status area under a form, because the repository rule allows a fixed-size status area; use Notification only for short messages that are not tied to one form.
- ✅ TextEditor (2026-12-14): different tools. The shared TextEditor is a Monaco code editor (KoMandir). Shravanam has its own local TextEditor.svelte (8 files) and does not use the shared one. Keep both; no merge.
- ✅ IconButton: removed from the package; Button with icon replaces it. ✅ Checked 2026-12-14: no KoMandir source file imports it.
- ✅ PickerFilter check button: compact order is mark, text, then icon. Checked 2026-12-14: only the Rachana review page FileUiPlayground.svelte uses UiPickerFilter. [ ] In stage 6, remove that demo use and move the component to `.deleted`.
- ✅ TimelineMarkerName (2026-12-14): it is not a popup but a label with a text field, and Rachana already shows it inside a popup (TimelineRuler, ArrangerWorkspace). [ ] In stage 6, replace it with UiField and UiTextInput in those 2 Rachana files, then remove it.

## Stage 5 - kept as they are

- [ ] Shared already, no change: ConfirmPopover, WheelButton, IconPicker (better popup than the Rachana track icon picker), SvgIcon, NumberStepper, DataTable, TableRow, RowSweepHandle (used in KoMandir comparison rows and settings lists), StartupScreen.
- ✅ ParameterTile: made compact earlier.
- [ ] Both kept: WindowDialog.
- [ ] KoMandir version: Dropdown, ColorPicker behavior (C07), table behavior (C05).
- [ ] Local to its application: TimelineFlag.
- [ ] Progress bar from Shravanam: the coarse and fine scrubbing with cancel is already the shared `UiPositionSlider`; it moves into `@karatala/ui` with stage 1.

## Stage 6 - consumers

- [ ] Move KoMandir, Rachana and Shravanam imports to `@karatala/ui`, one application at a time, with the user's delivery decision for each pin.
- ✅ KoMandir number inputs use NumberStepper (2026-12-14), 21 of 29. ✅ The three optional fields in the file color rules (empty means "Any") use NumberStepper too (2026-12-14): in field mode it shows the value and the native placeholder when empty, and with bind:value only an emptied field clears the value; the review page Playground keeps its 2 native inputs.
