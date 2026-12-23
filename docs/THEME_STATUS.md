# Theme roles and guide

This is the history of the first theme trials. The current rules are in [app-theme](../packages/karatala-ts/src/app-theme/AGENTS.md) and [ui-theme](../packages/ui-theme/README.md); the /themes page, the presets and the color aliases were removed on 2026-12-23.

Owner: karatala-ts owns the CSS alias contract and memory examples. Application plans own palette policy, root connection and device acceptance.

## First color layer

- ✅ Found Rachana src/frontend/ui/application-theme.ts and src/themes/interface-theme.css at 9054f651. Notation and instrument colors are separate owners.
- ✅ Matched KoMandir workbench/control/tab/list roles against the existing demo/palettes.json source snapshot and current controls. Keep selection distinct from the workbench accent.
- ✅ Reviewed Shravanam src/theme.css at 5113654. It supplies prepared Rachana controls, not a third approved control design.
- ✅ Extracted 12 semantic aliases into CSS-only @karatala/ui-theme, with no runtime, default palette or layout dependency. Mappings read existing tokens in one direction.
- ✅ Added /themes and isolated /theme-preview/rachana and /theme-preview/komandir with real controls. Palette/accent edits are memory-only; fields and selection retain their values.
- ✅ Added docs/UI_GUIDE.md and /guide. The full list comes from the generated catalog; source plans keep product approval.
- ✅ Shared demo/package type checks pass with zero errors and warnings. /guide contains all 68 generated component links.
- ✅ Browser checks cover real dark/light and Shravanam colors, retained text/selection, Rachana fill editing versus KoMandir confirmed ColorPicker editing, and document-to-popup color inheritance. Invalid hex input gives a concrete recovery example; the reserved 48 px status area leaves the following content at the same position. Returning from Shravanam colors restores Rachana values.
- [ ] Browser automation reports MutationObserver.observe diagnostics during iframe inspection. A controlled page error listener still reports no page errors. The source of the automation log is not confirmed; do not change a component on that evidence. Standalone controls and the checked actions work. Native and full automated acceptance remain separate.
- [ ] Connect optional aliases to application roots after delivery and review. This iteration keeps existing application palettes and component implementations.

## Decisions to view before changing components

- [ ] KoMandir couples accent/focus and uses workbench background for primary text. Decide whether independent focus/on-accent values are needed only after viewing /themes.
- ✅ Corrected the initial popup/control mapping after checking real shells: KoMandir MiniPopup uses workbench-surface; controls and Dropdown lists use workbench-raised. The popup alias now describes the MiniPopup shell. This corrects the role map without changing those controls.
- [ ] A common application palette generator and saved schema are not selected. Demo review presets do not define application theme storage or migrate saved themes.
- [ ] Native WebView, touch/pen, custom high-contrast palettes, screen-reader and multiwindow acceptance remain application work.

## Popup and menu corrections, 2026-11-27

- ✅ Added the prepared UiTextInput to KoMandir's theme popup with memory binding and local semantic text/field/focus inputs. The full Rachana stylesheet is not loaded there.
- ✅ Found the oversized Dropdown text: the trigger inherited 12 px from its wrapper, but its body portal inherited the documentation root's 16 px font. Native buttons also kept the browser's Arial default. Preview documents now supply the standard root font and native form inheritance.
- ✅ Added explicit preview palette adjustments for visible button surfaces in KoMandir, Rachana light and Shravanam colors. Rachana dark source colors remain the reference. These memory-preview adjustments do not migrate application palettes.
- ✅ Final shared Svelte/type checks: zero errors and warnings. Browser checks passed in all six palettes: popup buttons/fields use 12 px, values survive closing and palette changes, Escape closes the active popup, and KoMandir Save reads the new field. Both standalone Dropdown/UiSelect pages also use 12 px options and publish the selected value.
- ✅ Checked actual button/popup colors after the preview adjustments. Rachana dark colors match the previous reference. Other default button surfaces are visibly separate from their popup; no borders or decorative shadows were added. These checks do not claim native-device or full accessibility acceptance.

## Field and common color editor corrections, 2026-11-27

- ✅ Editable text, numeric, multiline and dropdown fields now reserve a bottom focus line, with no surrounding border or full color outline. Removed the legacy Rachana popup rule that overrode the field styles. Functional button, slider, table and color-wheel focus indicators remain.
- ✅ Added popup-field as the thirteenth color role. Popup fields mix the popup surface with text at 24%; popup components map it locally to the existing field token and restate the field alias without a cycle. Window fields derive the same mix from their actual shell. Existing application palette values are retained.
- ✅ Both picker variants use the selected KoMandir editor. One body scroller owns the wheel and fields; heading and actions stay outside it. Pointer opening starts at the form without scrolling down to Hex. Keyboard opening focuses Hex. The wheel shrinks for short viewports and rows keep their natural height inside the scroller. Invalid-color help has reserved space.
- ✅ Browser checks covered distinct popup field colors across the six palette choices, bottom-only text/Hex focus, Apply, Cancel, invalid Hex and RGB keyboard selection. At 360 x 320 the KoMandir popup is 296 px high, its outer shell does not scroll, rows do not overlap and its actions remain visible at y=300. Rachana nested Escape closes the picker first, retains the parent and restores the keyboard trigger; the next Escape closes the parent. These are browser checks, not touch/native acceptance.
- [ ] Publish and connect these control changes before application acceptance. The optional root color-alias connection remains a separate step.

## Color unification trial, 2026-11-28

- ✅ Added demo/src/theme-review.css for the requested trial on /themes and its isolated theme previews. The mode marker is restored when the preview is removed. Package styles and application connections are unchanged by this trial.
- ✅ KoMandir Commander and Dark use the same accent fill and white text for Save and the active segment. Check-buttons use white text and the inactive segment surface. The highlighted Dropdown option uses accent fill and white text; the check mark still identifies the committed value.
- ✅ KoMandir dark previews use a bottom keyboard-focus line and mouse-only text/icon glow with Rachana's glow strength. Native range focus uses an inset bottom line without changing its height. Light keeps its existing color states.
- ✅ Text fields use the closed Dropdown surface, including popup fields. KoMandir uses the prepared UiTextInput with local color inputs. Literal palette values keep the popup-field override free of token cycles.
- ✅ Rachana previews use darker disabled filled buttons. Checked boxes have a white surface and an accent mark. Unchecked boxes follow the caption color and hide the mark.
- ✅ Demo type checks passed with zero errors and warnings. Browser checks covered Commander, Dark, Light, Rachana default/light and Shravanam colors; matching primary/segment and field/Dropdown colors; checked/unchecked marks; menu highlight; keyboard focus; mouse hover; and popup fields. Color editor wheel controls keep absolute positioning, and Cancel retains the original accent.
- [ ] Review the live trial before moving selected colors or state rules into package styles or application palettes. Native, touch and application acceptance remain separate.

## Corner roles and select presentation, 2026-11-28

- ✅ Added six separate --karatala-radius-* settings with Rachana and KoMandir presets. Prepared buttons, joined segments, text/multiline/number fields, selects, checkbox marks, MiniPopup shells and the common color editor use the settings. Source fallbacks remain available without an adapter; circles and joined internal edges retain their shape.
- ✅ Selected Rachana's field and compact menu-row presentation for both Dropdown implementations. One select-presentation.css owns the shared geometry. Both use the bundled KoMandir outlined chevron. Selection, gestures, keyboard handling, focus return and overlay stacks remain in their existing code.
- ✅ /themes now shows Rachana dark, Rachana light and Shravanam in one column, and Commander, Dark and Light in the other. Each compact frame has a direct ?palette= page. Compact layout keeps native control sizes, a reserved status area and memory state.
- ✅ Shared demo type checks passed with zero errors and warnings after refreshing the local file dependency without install scripts.
- ✅ Browser checks loaded all six initial palettes with matching field/Dropdown colors and no horizontal overflow. Rachana fields and selects resolve to 4 px corners; KoMandir resolves to 6 px. Both triggers are 26 px high and use the same outlined SVG. Both menus use 26 px rows, 3 px by 7 px padding and 2 px row corners. Keyboard selection, Escape and a standalone Rachana popup field were checked. Direct comment pages have no nested frames.
- ✅ Both ordinary component pages also open, publish a selected value and disable the trigger without the optional theme adapter. Their native 4 px and 6 px field fallbacks remain distinct.
- [ ] The user reports that Annotate starts but cannot select a control in the embedded examples. Direct Open for comments pages remove the iframe boundary for that action. Confirm annotation there; the page change does not prove that the browser annotation tool is fixed.
- [ ] Review the six examples, then publish the shared commit and update consumers as a separate delivery step. Application pins remain unchanged.

## Live palette experiment controls, 2026-11-28

- ✅ Each theme has a 2x6 Text/Fill swatch matrix for accent, disabled action, input, popup, panel and ordinary button, plus six prepared corner-radius steppers. The parent editor uses a stable palette. Same-origin, source-checked messages apply known color/radius values only to the selected preview document. Changes remain in memory.
- ✅ Added optional ColorPicker onPreview / UiColorPicker onpreview and opt-in draggable headings. Valid edits preview immediately. Apply commits; Cancel, Escape and closing restore the opening color. Defaults preserve existing caller behavior. Pointer capture, keyboard arrows, zoom conversion and viewport bounds belong to the private popup-drag helper.
- ✅ Both variants show actions, a disabled action, check button, switch, text and multiline fields, number stepper, slider, Dropdown, segments, an item ColorPicker and a permanent popup surface with matching controls. The surface uses existing shell styles without dismissal behavior. Open popup continues to mount the real overlay. Specific controls remain in separate sections.
- ✅ Frames report content height instead of clipping or scrolling inside an arbitrary sample height. Grid rows align the three palette pairs. Theme controls load only on /themes; other catalog routes retain their style graph.
- ✅ Swatches copy their color by pointer drag within or between theme editors. A movement threshold preserves normal picker clicks; canceled drags do not copy. All six radius fields fit one row and preview valid typed values immediately. Their input surface matches the surrounding control. Lighter cards separate all six theme blocks.
- ✅ Both picker wrappers accept an optional cancellable colorSampler. The browser helper checks EyeDropper support at the browser boundary. Sampling keeps the popup open, updates the draft and optional preview, and aborts on close. Unsupported hosts show a disabled action with guidance; existing callers have no new action unless they supply the capability.
- ✅ Browser checks verified immediate accent, input, popup, panel, ordinary and disabled action edits; popup fields and Dropdown share the changed field role. Radius changes reach regular and popup fields. Apply survives a later Cancel; Cancel/Escape restore values. Picker movement works with pointer and keyboard. All six editors report 12 colors and six radii. A normal picker without preview retains its committed item color while editing.
- ✅ Browser checks verified cross-theme color copying without opening a popup, the six-field single row, uniform field surfaces and immediate typed radius changes from 4 px to 0 px and back. The Eyedropper action is available in this browser and returns without an error when no color is selected.
- [ ] Confirm actual screen-pixel selection manually. Browser automation did not retain the native sampling mode long enough to select a pixel. This does not prove native WebView support.
- ✅ Audited existing Rachana focus lines. Shared f0e3996 introduced the reserved transparent bottom border and colored focus line. Rachana 6a4f7b63 pinned that version and updated dialogs.css/interface-theme.css on 2026-11-27. These changes predate the later theme experiments. This iteration does not change application pins or revert that earlier integration.
- ✅ Final demo type checks passed with zero errors and warnings. The generated catalog retains 69 public component pages and includes the new optional props. Browser logs reported no page errors during the checked actions.
- [ ] Review experimental colors, corners and behavior before application adoption. Browser examples do not prove native, touch or full accessibility acceptance.

## KoMandir macOS 15 palette trial, 2026-11-28

- ✅ KoMandir Dark and Light on /themes and their direct theme-preview pages use opaque macOS 15-style sRGB samples with blue accents: #0a84ff in dark and #007aff in light. Neutral window, popup, button and field surfaces replace the earlier tinted samples. Checked marks and switch thumbs use the white on-accent role. Existing control sizes and behavior remain.
- ✅ The values are an approximation for review, not captured AppKit values. Apple defines [semantic macOS color roles](https://developer.apple.com/design/human-interface-guidelines/color#macOS); native colors can depend on materials, desktop tinting and accessibility settings. No native material rendering is added here.
- ✅ The overrides stay in demo/src/theme-preview.ts and theme-review.css. palettes.json remains the source snapshot for ordinary component pages. Commander, Rachana and application pins are unchanged. No shared component style or application palette is changed.
- ✅ Demo type checks passed with zero errors and warnings. Browser checks verified both palettes, fields inside and outside popups, white text on blue primary actions and highlighted menu items, and white checked marks and switch thumbs. Swatch editors show the new resolved colors.
- [ ] Review the two live samples before selecting colors for an application.

## Keyboard focus trial, 2026-11-28

- ✅ Found missing visible focus on Rachana primary actions and clipped inner button outlines in UiNumberStepper. Added demo/src/focus-review.css for theme documents and the parent palette editor only. Buttons use a bottom line over their content; accent-filled buttons use the on-accent color so the line stays visible against the fill. Existing Dropdown and native range indicators remain; color-wheel handles keep their 3 px outline.
- ✅ UiNumberStepper uses one full-width bottom line while its minus button, field or plus button has focus-visible. Inner button and input indicators are suppressed, including stronger native input rules. The line disappears when focus leaves the control. Control dimensions, keyboard actions and Tab stops stay unchanged; no shared component or application style is changed.
- ✅ Demo type checks passed with zero errors and warnings. Browser checks covered primary actions and the composite line in all six palettes, transitions through all three number-field segments, close buttons, switches, selected segments, popup actions, parent swatches/radius fields and the native color-wheel outline. The extra inner field line in KoMandir is absent.
- [ ] Review the keyboard-focus trial with Tab and Shift+Tab before application adoption.

## Selected review colors, 2026-11-29

- ✅ Captured all six live theme editors before source edits or page reload: 72 Text/Fill colors and 36 corner values. A separate raw backup was saved outside the watched demo folder. demo/src/theme-presets.json now owns the exact reviewed values, including separate disabled text/fill and popup colors.
- ✅ theme-editing.ts applies the preset for an explicit variant/palette on mount and palette changes. Both /themes frames and direct comment pages start from the same values. Further live edits remain local drafts with the existing Apply/Cancel behavior; application palettes and shared control styles are unchanged.
- ✅ Demo type checks passed with zero errors and warnings. After reloading /themes, all 72 colors and 36 radii matched the live snapshot with no differences. Direct preview palette changes restored the selected values; Cancel after a temporary popup-color preview returned to the saved opening color.
- [ ] Application adoption of the selected roles, focus states and corner settings remains a separate connection step. Native WebView/touch and actual eyedropper pixel selection still need acceptance.
