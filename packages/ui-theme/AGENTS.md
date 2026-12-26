# UI theme styles

## Purpose

- Give shared controls their theme-owned sizes and the button color rules. The colors are the shared tokens of @karatala/karatala-ts/app-theme.

## Ownership

- rachana.css and komandir.css set only the sizes (--karatala-radius-*, glow, font weights); komandir.css also maps the table, tab and editor colors of KoMandir. README.md owns the token list and limits. Rachana and KoMandir keep different corner sizes.
- Applications own system-mode selection, persistence and product-specific colors. Shravanam uses rachana.css because its approved controls have those sizes.

## Local Contracts

- This package contains CSS only. Do not add a runtime, automatic theme selection, layout rules or default application colors. Radius settings cover control, field, popup, menu, option and mark; functional circles and joined edges keep their shape.
- Read --karatala-color-<token> directly. Do not add an alias for a token, and never define a token by itself: that makes a variable cycle.
- Select one size file on document.documentElement. Portals need the same document theme.
- Popups, windows and pages use the same field token (user decision 2026-12-22).
- Color roles do not authorize changes to component dimensions, state, focus, selection meaning or application content colors.

## Verification

- The demo pages /theme-tokens and /theme-matrix show every theme with real controls. Type checks alone do not verify CSS resolution.

## Child DOX Index

- No child scopes.
- buttons.css owns the approved button colors (accent, danger, disabled, flat and check button rules). The text color always comes from the pair of the fill: on-neutral, on-accent or on-danger. Never use on-neutral or text on an accent or danger fill: in the light theme they are dark (user report 2026-12-26). It is opt-in: an application sets data-karatala-buttons on the root element; the colors are the shared tokens. Disabled controls with a surface look the same in every theme: the disabled fill and text color at full opacity and the not-allowed cursor (user decision 2026-12-22); controls without a surface fade. The rise with an edge and the glow of buttons without a surface stay in the button components.
- tokens.css imports buttons.css and covers the places where controls still mix a hover, pressed or text color themselves, for a root with data-karatala-tokens (app-theme setThemeTokens). When the controls read the tokens, move its rules into them and remove the file. A page tab (UiSegmentedButton current="page") is a selected segment in both files, the same as aria-pressed. In a dialog header only filled text buttons use the neutral button colors; icon buttons there have no surface.
- All shared components read only the --karatala-color-* tokens (2026-12-23). komandir.css also maps table (table, table-text, table-header, table-header-text, table-grid, table-hover, table-cursor), tab (tab, tab-text) and editor colors from the KoMandir --theme-list-*, --theme-tabs-* and --theme-editor-background values, and takes the KoMandir radii from --ui-corner-radius. A local override sets the token itself; never set a --theme-* value for a component.
- A segment group or segment button can set --ui-segment-surface, --ui-segment-hover, --ui-segment-active, --ui-segment-active-hover, --ui-segment-group-surface and --ui-segment-text for itself, for example the colored timeline filter. Without them the neutral, accent and surface tokens apply. --karatala-glow-strength and --karatala-font-weight-normal and -strong are sizes, not colors.
