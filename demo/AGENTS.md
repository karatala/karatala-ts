# Component catalog

## Purpose

- Own the local catalog of the extracted UI variants and their memory-only examples.

## Ownership

- App.svelte provides component pages at /rachana/Name and /komandir/Name, and shared family pages at /compare/family.
- Preview.svelte loads one variant at /preview/variant/Name. RachanaDemos and KomandirDemos render the actual package components.
- vite.config.ts resolves one Svelte peer and the workspace ui-komandir source for both variants. Shared CSS and private renderer edits must not remain hidden behind a copied file dependency in the demo.
- /decisions is the user's review page for shared component, behavior and style choices. decisions.ts builds component questions from catalog.json pairs and holds the curated behavior (C03-C07) and style questions; each question shows real preview iframes. The dev-only Vite middleware in vite.config.ts reads and writes ../docs/ui-decisions.json through /api/decisions. That file is the user's record of choices; read it before merging components or adopting styles, and never fill it in for the user.
- /guide lists prepared controls from catalog.json. docs/UI_GUIDE.md owns full usage rules; do not create a second handwritten register.
- /themes uses independent /theme-preview/rachana and /theme-preview/komandir documents with real controls, source-derived color snapshots and ui-theme aliases. theme-preview.ts owns memory palette updates and restores document values on disposal. Themes loads lazily so its KoMandir editor stylesheet cannot change other catalog routes. This is not application theme persistence or a common palette generator.
- Theme palettes are named Rachana, Shravanam, KoMandir (former Commander), Dark and Light. Dark and Light use the opaque macOS 15 blue-accent approximations in theme-preview.ts; the Rachana Light palette uses the same macOS 15 light colors. All palettes are meant to become available to every application later. Keep them separate from palettes.json, which remains the source snapshot used by ordinary component examples. KoMandir, Rachana and application palettes keep their owners. These fixed sRGB samples do not reproduce native materials, desktop tinting or system accessibility settings.
- theme-examples.ts lists the three palettes per column. /themes mounts all six compact previews; ?palette= selects the initial palette and ?compact=1 changes only example layout. Open for comments links to the same palette as a top-level document. Iframe element annotation is not verified; do not claim that the application annotation tool is fixed.
- ThemeEditor owns each 2x6 text/fill swatch matrix and six prepared radius steppers. Its stable editor palette stays in the parent document, so draggable UiColorPicker popups can move outside the example frame. theme-editing.ts accepts only known color/radius values from the same-origin parent, reports resolved initial colors and content height, and restores edited root values on disposal. Edits stay in memory; Apply keeps a preview, while Cancel or Discard restores the color at opening; a changed or invalid draft keeps the editor open on implicit dismissal, with no question.
- @karatala/ui-theme/presets.json owns the six reviewed color/radius presets captured from the live page before source edits on 2026-11-29. theme-editing.ts applies the selected variant/palette preset on mount and palette changes in both embedded and direct theme previews. Ordinary component previews use the same reviewed default palette and root adapter, so they do not fall back to the source gold accent. Further edits stay in memory. Keep this review data separate from source snapshots, package defaults and application theme storage.
- swatch-drag.ts copies a color between registered swatches with pointer capture and a movement threshold; a normal click still opens the picker. Radius fields use UiNumberStepper form-field mode in one row, with uniform surfaces and demo-only hidden step buttons. Lighter editor cards separate the six examples without decorative borders. Color sampling is an explicit browserColorSampler capability; it never starts on import.
- ThemeFields supplies the same prepared text, numeric, multiline and slider controls to both variants. Both theme documents also show equivalent action, checkbox, switch, select, segment and item-color examples. A permanent popup surface uses the existing UiMiniPopup shell styles and real controls without overlay or dismissal behavior; Open popup still mounts the real interactive component. Specific sections retain UiStepControl/UiWheelButton and KoMandir IconButton/UiRowSweepHandle.
- Preview frames fit their content. Align the palette pairs by grid rows; do not add nested scrolling or arbitrary empty sample height. Experimental role mappings and native-style adapters for shared fields stay in theme-review.css.
- Keyboard focus comes from the package components, as in the applications (2026-12-14); the demo has no focus trial file. Only the demo page chrome styles its disclosure rows (styles.css summary line). theme-review.css sets --karatala-color-edge to #a6a6a6 for light palettes, the same as the light presets.
- preview-document.css supplies the standard document and inherited form-control font to preview roots, including body portals. Theme previews adjust low-contrast button surfaces explicitly and preserve Rachana dark source colors. KoMandir's popup reuses UiTextInput with local semantic text/field/focus mappings; do not import the full Rachana stylesheet into that document.
- theme-editing.ts sets the --karatala-* roles of each editor color directly on the preview root (roleProperties: accent, on-accent, button roles, field and popup-field, field-text, popup and popup-text, text and background). theme-review.css (2026-12-14) has no component color overrides any more: it imports buttons.css, bridges the Rachana --ui-* tokens to the edited roles on body (Rachana controls still read --ui-* first), keeps plain segment groups on the edited accent, colors .theme-case, keeps the macOS 15 white marks and sets the light edge grey. Never load it in applications. A check on 2026-12-14 compared every visible element of the six previews before and after this change: only the role sample swatches changed (they now show the edited roles).
- UiSplitButton examples pass both trigger for focus return and anchor for placement to UiContextMenu. A trigger alone does not anchor the menu. Preserve the component APIs.
- Reviewed disabled colors already define muted text and fills. Rachana previews display those colors at full opacity, without applying a second opacity fade to the whole button. Keep this trial in the demo.
- The KoMandir UiIcon example uses memory URLs to show a loaded application icon, a failed native image with a theme fallback and an explicit override. It never requests a real file or starts a program.
- catalog.json is a runtime catalog generated by ../scripts/update-catalog.ts from package sources and demo markup. Normalize captured source/usage line endings to LF so Windows and Linux produce the same metadata. Refresh it when components or examples change.
- UiParameterTile has square and wide memory examples in the number family. Both use the real shared control, exact fractional values and start/commit/cancel callbacks; cancellation restores the opening value without application state or devices.
- The UiPositionSlider release example enables a ten-unit precision span, caller-owned formatting and a Cancel seek caption. Hold/fine navigation and cancellation change only the memory value; the ordinary live slider beside it keeps the native path.
- UiSwipeAction wraps a memory card with a real child action. The disabled control, swipe callback and focus-revealed removal button only change example status; they never delete files or application records.
- The UiTextInput page pairs an ordinary field with an optional leading-icon field bound to the same memory value, beside a native time field. The icon is decorative; each field keeps its own accessible name and disabled state.
- UiSegmentedGroup shows default, plain and primary appearances. The primary example joins one rectangular primary action to its square options button; each uses real memory-only callbacks.
- UiSegmentedControl pairs normal choices with the standard flat mode used by command palettes. Both groups share memory selection and disabled state; flat changes only the button surface interaction.
- text-editor-runtime.ts and text-editor-worker.ts supply the local Monaco engine/worker to the UiTextEditor memory example. Keep editor strings and changes inside that example; the package owns no engine bundle or file I/O.
- Keep opt-in plain segmented groups transparent in theme trials, including selected, hover and disabled states. Their text and focus line follow the edited accent, not the on-accent color used for filled segments. Rachana-specific theme examples include this mode. The UiButton page shows an explicit size/iconSize sample beside unchanged defaults.

- startup-preview.html and src/startup-preview.ts render @karatala/ui-bootstrap outside the Svelte preview graph. StartupScreen has its own catalog page; clipboard, reload and window callbacks use memory only.

## Local Contracts

- Keep examples independent of application source, settings, files, devices and update services. Use memory data and callbacks.
- Keep both variants visible in a family. Do not normalize their behavior to make a comparison match.
- Pair controls by name or the explicit Checkbox/UiCheckButton, Select/UiDropdown, ModalDialog/UiWindowDialog and Help/UiHelpButton aliases. Keep unpaired controls visible on their own row.
- Use one document per preview iframe. The preserved global selectors and overlay stacks must not leak between variants or into the documentation shell.
- Each public component needs its own page and a real rendered example. Do not replace a component with a screenshot or copied control markup.
- Keep result/status space reserved. Longer source and integration details belong in disclosure sections.
- Host defaults use bundled icons and English labels. Window examples omit persistence keys; native and application capabilities require explicit host callbacks.
- icon-picker-memory.ts owns the UiIconPicker memory catalog, alias/theme samples, file-resource metadata and signal-aware loaders. Its artwork comes from the source Lucide folder/file SVGs under the package icon license record. Never access real files or application caches in these examples.

## Verification

- bun run check:demo from the repository root checks the packages and demo. bun run demo starts loopback port 3212 without opening a browser.
- The initial 65 preview routes and the added UiIconPicker route were mounted in the hidden browser. Representative number, color, menu, window and picker actions were checked. This is not device or full application acceptance.
- On 2026-11-29, the selected control rules passed check:demo with no errors or warnings. Hidden-browser checks covered UiSplitButton anchoring, Rachana palette and native disabled states, the 32 by 19 px switch, one value Tab stop and both numeric steps, bounds, both color wrappers, valid/invalid dismissal questions, confirmation Tab/Escape, nested popup focus, tool-row movement and preview rollback. All 72 saved theme colors remained unchanged. Native WebView, touch and actual screen sampling remain separate checks.

## Child DOX Index

- No child scopes.
- The UiTabSurface example reproduces the KoMandir folder tab row: tabs with a close button that appears on hover, joined to an address header with the accent top border. The UiContextMenu example reproduces the file table menu: heading, commands, a submenu, a faint separator and compact action rows. Menu, tab and ghost icon buttons are excluded from the theme-review button fill.
