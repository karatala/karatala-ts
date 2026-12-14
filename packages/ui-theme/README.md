# UI color and corner roles

An optional CSS-only layer for shared presentation. Existing Rachana and KoMandir controls keep their native tokens, sizes, styles and behavior. The aliases read the application's current palette. They do not install a new palette or select light/dark mode.

```ts
import "@karatala/ui-theme/rachana.css";
document.documentElement.dataset.karatalaTheme = "rachana";
```

KoMandir uses komandir.css and data-karatala-theme="komandir". Shravanam uses rachana.css with its existing Rachana control tokens. Install the selected adapter on the document root, together with the existing control styles and application palette. Each detached window or iframe owns its document theme. A subtree override does not recompute an alias inherited from its ancestor; restate the aliases at that boundary or use a separate themed document. Existing controls also portal to their document.

New shared presentation can use background: var(--karatala-color-background) and color: var(--karatala-color-text). @karatala/ui components read only the --karatala-color-* roles (2026-12-14); the KoMandir application loads komandir.css and sets data-karatala-theme="komandir". A subtree that needs other colors overrides the role itself, for example --karatala-color-field. Rachana controls and the few shared controls that Rachana wraps (Switch, NumberStepper, ResizeHandle, ShortcutEditor) still read the --ui-* token first and the role as the fallback, for example var(--ui-text, var(--karatala-color-text)), until the Rachana applications define the roles. A component that changes a source token locally (for example a popup field) restates the matching alias at that boundary. Change the application's source values to recolor both; setting an alias alone changes only presentation that reads it. Do not define a source token in terms of its own alias because that creates a variable cycle.

| Role suffix after --karatala-color- | Rachana source | KoMandir source |
| --- | --- | --- |
| background | --ui-surface | --theme-workbench-background |
| control | --ui-control-surface | --theme-workbench-raised |
| control-hover | --ui-control-hover | --theme-workbench-hover |
| field | --ui-field-surface, then --ui-control-surface | --theme-workbench-input |
| surface | --ui-shell-surface, then --ui-surface | --theme-workbench-surface |
| popup | --ui-menu-surface | --theme-workbench-surface |
| popup-field | popup mixed with --ui-menu-text at 24% | popup mixed with --theme-workbench-foreground at 24% |
| text | --ui-text | --theme-workbench-foreground |
| muted | --ui-text-muted | --theme-workbench-muted |
| accent | --ui-accent-fill | --theme-workbench-accent |
| on-accent | --ui-on-accent | --theme-workbench-background |
| focus | --ui-accent | --theme-workbench-accent |
| selection | --ui-table-selected-surface, then system Highlight | --theme-list-selection-background |
| on-selection | --ui-table-selected-text, then system HighlightText | --theme-list-selection-foreground |
| table, table-text | not mapped | --theme-list-background, --theme-list-foreground |
| table-header, table-header-text | not mapped | --theme-list-header-background, --theme-list-header-foreground |
| table-grid, table-hover, table-cursor | not mapped | --theme-list-grid, --theme-list-hover-background, --theme-list-cursor |
| tab, tab-text | not mapped | --theme-tabs-background, --theme-tabs-foreground |
| editor | not mapped | --theme-editor-background |

Popup shells use popup-field locally to separate editable fields from their background. They restate the field alias at that boundary. This derived color never reads field, so the local mapping has no variable cycle. Windows with a different shell background derive the same 24% mix from that background.

The popup role describes the MiniPopup shell. KoMandir uses workbench-surface for that shell and workbench-raised for default controls. Both Dropdown variants now use the native field surface through the shared Rachana presentation. Focus and accent share a source; primary button text uses the workbench background. Rachana can use different focus/accent/on-accent values. Selection and accent remain distinct roles. The /themes demo shows these contracts, with explicit preview adjustments that keep buttons visible against popup surfaces.

## Corner settings

Corners are style settings, separate from color roles. The adapters supply the following defaults. Set these custom properties after the adapter rule or in the application's theme update. Portaled menus and popups read the same document settings. Controls also have native fallbacks when the adapter is not used.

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

KoMandir connects komandir.css to its application root (2026-12-14). The Rachana applications are not connected yet. The shared demo owns memory examples; application plans own later connection and device acceptance. See ../../docs/UI_GUIDE.md and ../../docs/THEME_STATUS.md.

Color aliases do not isolate the legacy global selectors. Select the host's prepared control/style variant; do not load both complete variant stylesheets into one document without reviewing their collisions. Family and theme comparisons use independent iframe documents.
