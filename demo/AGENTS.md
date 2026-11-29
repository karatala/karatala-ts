# Component catalog

## Purpose

- Own the local catalog of the extracted UI variants and their memory-only examples.

## Ownership

- App.svelte provides component pages at /rachana/Name and /komandir/Name, and shared family pages at /compare/family.
- Preview.svelte loads one variant at /preview/variant/Name. RachanaDemos and KomandirDemos render the actual package components.
- vite.config.ts resolves one Svelte peer and the workspace ui-komandir source for both variants. Shared CSS and private renderer edits must not remain hidden behind a copied file dependency in the demo.
- /guide lists prepared controls from catalog.json. docs/UI_GUIDE.md owns full usage rules; do not create a second handwritten register.
- /themes uses independent /theme-preview/rachana and /theme-preview/komandir documents with real controls, source-derived color snapshots and ui-theme aliases. theme-preview.ts owns memory palette updates and restores document values on disposal. Themes loads lazily so its KoMandir editor stylesheet cannot change other catalog routes. This is not application theme persistence or a common palette generator.
- KoMandir Dark and Light theme previews use the opaque macOS 15 blue-accent approximations in theme-preview.ts. Keep them separate from palettes.json, which remains the source snapshot used by ordinary component examples. Commander, Rachana and application palettes keep their owners. These fixed sRGB samples do not reproduce native materials, desktop tinting or system accessibility settings.
- theme-examples.ts lists the three palettes per column. /themes mounts all six compact previews; ?palette= selects the initial palette and ?compact=1 changes only example layout. Open for comments links to the same palette as a top-level document. Iframe element annotation is not verified; do not claim that the application annotation tool is fixed.
- ThemeEditor owns each 2x6 text/fill swatch matrix and six prepared radius steppers. Its stable editor palette stays in the parent document, so draggable ColorPicker popups can move outside the example frame. theme-editing.ts accepts only known color/radius values from the same-origin parent, reports resolved initial colors and content height, and restores edited root values on disposal. Edits stay in memory; Apply keeps a preview, while Cancel/Escape restores the color at opening.
- theme-presets.json owns the six reviewed color/radius presets captured from the live page before source edits on 2026-11-29. theme-editing.ts applies the selected variant/palette preset on mount and palette changes in both embedded and direct previews. Further edits stay in memory. Keep this review data separate from source snapshots, package defaults and application theme storage.
- swatch-drag.ts copies a color between registered swatches with pointer capture and a movement threshold; a normal click still opens the picker. Radius fields use UiNumberStepper form-field mode in one row, with uniform surfaces and demo-only hidden step buttons. Lighter editor cards separate the six examples without decorative borders. Color sampling is an explicit browserColorSampler capability; it never starts on import.
- ThemeFields supplies the same prepared text, numeric, multiline and slider controls to both variants. Both theme documents also show equivalent action, checkbox, switch, select, segment and item-color examples. A permanent popup surface uses the existing MiniPopup shell styles and real controls without overlay or dismissal behavior; Open popup still mounts the real interactive component. Specific sections retain UiStepControl/UiWheelButton and KoMandir IconButton/CheckMark.
- Preview frames fit their content. Align the palette pairs by grid rows; do not add nested scrolling or arbitrary empty sample height. Experimental role mappings and native-style adapters for shared fields stay in theme-review.css.
- focus-review.css owns the keyboard-focus trial in theme documents and the parent theme editor. Buttons use an overlaid bottom line; accent-filled actions use the on-accent color. UiNumberStepper shows one full-width line while any segment has focus-visible, with inner indicators suppressed. Keep sizes, Tab stops, arrow actions and pointer-focus release unchanged. Preserve native color-wheel indicators. Ordinary component pages and application styles are outside this trial.
- preview-document.css supplies the standard document and inherited form-control font to preview roots, including body portals. Theme previews adjust low-contrast button surfaces explicitly and preserve Rachana dark source colors. KoMandir's popup reuses UiTextInput with local semantic text/field/focus mappings; do not import the full Rachana stylesheet into that document.
- theme-review.css owns the requested /themes color trial. Scope it to the root variant and data-theme-preview-mode; never load it in component pages or applications. KoMandir dark trials use white primary text, filled active segments, one bottom focus line and explicitly requested mouse-only text/icon glow. Rachana trials darken disabled filled buttons and invert checkbox mark colors. Use literal palette field values for popup-field overrides so popup token mapping has no cycle. Review precedes package adoption.
- catalog.json is a runtime catalog generated by ../scripts/update-catalog.ts from package sources and demo markup. Refresh it when components or examples change.
- text-editor-runtime.ts and text-editor-worker.ts supply the local Monaco engine/worker to the TextEditor memory example. Keep editor strings and changes inside that example; the package owns no engine bundle or file I/O.
- Keep opt-in plain segmented groups transparent in theme trials, including selected, hover and disabled states. Their text and focus line follow the edited accent, not the on-accent color used for filled segments. Rachana-specific theme examples include this mode. The UiButton page shows an explicit size/iconSize sample beside unchanged defaults.

- startup-preview.html and src/startup-preview.ts render @karatala/ui-bootstrap outside the Svelte preview graph. StartupScreen has its own catalog page; clipboard, reload and window callbacks use memory only.

## Local Contracts

- Keep examples independent of application source, settings, files, devices and update services. Use memory data and callbacks.
- Keep both variants visible in a family. Do not normalize their behavior to make a comparison match.
- Pair controls by name or the explicit Checkbox/CheckButton, Select/Dropdown, ModalDialog/WindowDialog and Help/HelpButton aliases. Keep unpaired controls visible on their own row.
- Use one document per preview iframe. The preserved global selectors and overlay stacks must not leak between variants or into the documentation shell.
- Each public component needs its own page and a real rendered example. Do not replace a component with a screenshot or copied control markup.
- Keep result/status space reserved. Longer source and integration details belong in disclosure sections.
- Host defaults use bundled icons and English labels. Window examples omit persistence keys; native and application capabilities require explicit host callbacks.
- icon-picker-memory.ts owns the IconPicker memory catalog, alias/theme samples, file-resource metadata and signal-aware loaders. Its artwork comes from the source Lucide folder/file SVGs under the package icon license record. Never access real files or application caches in these examples.

## Verification

- bun run check:demo from the repository root checks the packages and demo. bun run demo starts loopback port 3212 without opening a browser.
- The initial 65 preview routes and the added IconPicker route were mounted in the hidden browser. Representative number, color, menu, window and picker actions were checked. This is not device or full application acceptance.

## Child DOX Index

- No child scopes.
