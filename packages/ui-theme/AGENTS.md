# UI color and corner roles

## Purpose

- Give shared presentation code semantic color names and theme-owned corner settings without replacing application palettes.

## Ownership

- rachana.css and komandir.css expose opt-in color aliases and the separate --karatala-radius-* defaults. README.md owns the mapping, root contract and limits. Rachana and KoMandir keep different corner presets.
- Applications own palettes, system-mode selection, persistence, contrast decisions and product-specific colors. Shravanam uses the Rachana adapter because its approved controls use those tokens.

## Local Contracts

- This package contains CSS only. Do not add a runtime, automatic theme selection, layout rules or default application colors. Radius settings cover control, field, popup, menu, option and mark; functional circles and joined edges keep their shape.
- Keep mappings one-way from existing tokens to --karatala-color-*. Never feed an alias back into its own source token. A popup may map popup-field into its local native field token as specified below.
- Select one adapter on document.documentElement. Portals need the same document theme. Recompute aliases on the root where their source values change.
- Keep accent/focus coupling explicit. KoMandir MiniPopup reads workbench-surface and default controls read workbench-raised. Both Dropdown variants use their native field surface through the shared Rachana presentation. Do not treat all popup/menu shells as one source token or imply independent roles where the source couples them.
- popup-field derives a distinct editable surface by mixing popup/text at 24%. Popup components can use it as a local native field token and restate the field alias there; popup-field must never depend on field.
- Color roles do not authorize changes to component dimensions, state, focus, selection meaning or application content colors.

## Verification

- The demo /themes page uses real controls in isolated documents. Check live source-token updates, preserved control state, root/portal inheritance and both palette modes. Type checks alone do not verify CSS resolution.

## Child DOX Index

- No child scopes.
- buttons.css owns the approved button colors (one text color for all enabled buttons, accent, danger, disabled, flat and check button rules). It is opt-in: an application sets data-karatala-buttons on the root element and can set the --karatala-button-* roles (text, surface, accent, on-accent, disabled-text, disabled-surface). Disabled controls with a surface look the same in every theme: the disabled fill and text color at full opacity and the not-allowed cursor (user decision 2026-12-22); controls without a surface fade. The role defaults have zero specificity. The rise with an edge and the glow of buttons without a surface stay in the button components.
- tokens.css imports buttons.css and covers the places where controls still mix a hover, pressed or text color themselves, for a root with data-karatala-tokens (app-theme setThemeTokens). When the controls read the tokens, move its rules into them and remove the file. A page tab (UiSegmentedButton current="page") is a selected segment in both files, the same as aria-pressed.
- presets.json holds the approved theme presets (rachana original, light, shravanam; komandir komandir, dark, light): 12 colors and 6 corner radii each. The demo theme editor reads it. presets.css applies one preset with data-karatala-preset="<variant>-<palette>" to the roles the package already has (accent, button roles, radii). When presets.json changes, update presets.css to match.
- @karatala/ui components read only the --karatala-color-* roles (2026-12-14). komandir.css also maps table (table, table-text, table-header, table-header-text, table-grid, table-hover, table-cursor), tab (tab, tab-text) and editor roles from the KoMandir --theme-list-*, --theme-tabs-* and --theme-editor-background tokens, and takes the KoMandir radii from --ui-corner-radius. A local override sets the role itself (for example --karatala-color-field in MiniPopup and WindowDialog); never set a --theme-* token for a component.
- Common roles also cover segment fills (--karatala-color-segment, -segment-hover, -segment-active, -segment-active-hover), --karatala-glow-strength and font weights (--karatala-font-weight-normal, -strong). field-text and popup-text are mapped in rachana.css and komandir.css too (2026-12-14); text fields, the select field and NumberStepper read field-text, MiniPopup reads popup and popup-text, each with the text or surface role as fallback.
