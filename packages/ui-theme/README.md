# UI theme styles

CSS for the shared themes: the button color rules (buttons.css, imported by tokens.css) and the sizes of the Rachana and KoMandir controls (rachana.css, komandir.css). The colors come from @karatala/karatala-ts/app-theme.

```ts
import "@karatala/ui-theme/rachana.css";
import "@karatala/ui-theme/tokens.css";
import { applyThemePalette } from "@karatala/karatala-ts/app-theme";
document.documentElement.dataset.karatalaTheme = "rachana";
applyThemePalette(document.documentElement, "rachana");
```

KoMandir and Haribol use komandir.css and data-karatala-theme="komandir". Each detached window or iframe owns its document theme. Existing controls also portal to their document. A subtree that needs another color sets the token itself, for example --karatala-color-text on an image cover.

| Token after --karatala-color- | Use |
| --- | --- |
| background, surface, popup, field | window, side panels and cards, popups and menus, input fields |
| text, muted, edge, focus | normal text, secondary text, edge under a raised button, focus mark |
| neutral, on-neutral, neutral-hover, neutral-pressed | ordinary buttons and segments |
| accent, on-accent, accent-hover, accent-pressed | primary buttons, selected segments, checked marks |
| danger, on-danger | delete buttons, close crosses, error icons |
| danger-text | error text on a window, panel or popup; the same color as danger where a theme does not set it |
| disabled, on-disabled | disabled controls that have a surface |
| selection, on-selection | selected table and list rows |
| success, warning, info | messages |
| red, orange, yellow, green, mint, teal, cyan, blue, indigo, purple, pink, brown | things that are colored by kind |

KoMandir has more colors for its table (table, table-text, table-header, table-header-text, table-grid, table-hover, table-cursor), tabs (tab, tab-text) and editor (editor). komandir.css takes them from --theme-list-*, --theme-tabs-* and --theme-editor-background. Notation, playback, track, file status and syntax colors stay with their applications.

## Corner settings

Corners are style settings, separate from colors. The size files supply the following defaults. Set these custom properties after the adapter rule or in the application's theme update. Portaled menus and popups read the same document settings. Controls also have native fallbacks when the adapter is not used.

| Property | Rachana | KoMandir |
| --- | --- | --- |
| --karatala-radius-control | 5px | --ui-corner-radius, then 6px |
| --karatala-radius-field | 4px | --ui-corner-radius, then 6px |
| --karatala-radius-popup | 6px | --ui-corner-radius, then 6px |
| --karatala-radius-menu | 4px | --ui-corner-radius, then 6px |
| --karatala-radius-option | 2px | 2px |
| --karatala-radius-mark | 4px | 3px, or less when --ui-corner-radius is less |

Prepared buttons, segments, text/multiline/number fields, selects, checkbox marks, MiniPopup shells and the common color editor consume these roles. Set 0px for square corners. Functional circles and joined internal segment edges keep their geometry. Other specialized source shapes are not a reason to add feature-specific radius overrides.

UiSelect and Dropdown share select-presentation.css from ui-komandir, derived from Rachana UiSelect and menu-list.css. The outlined chevron comes from the bundled KoMandir sharedControls.dropdown geometry. This style choice does not combine their value, keyboard, pointer or overlay implementations.

Disabled opacity, active/hover derivation, danger/notice colors, keycaps, icon artwork and popup shadows remain with their existing style owners. Notation, playback, track colors, file comparison status and syntax colors remain application roles. Do not use a generic accent to replace those meanings.

See ../../docs/UI_GUIDE.md.

The tokens do not isolate the legacy global selectors. Select the host's prepared control/style variant; do not load both complete variant stylesheets into one document without reviewing their collisions. Family and theme comparisons use independent iframe documents.
