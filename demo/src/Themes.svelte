<script lang="ts">
  import { themeExamples } from "./theme-examples";
  import { onMount } from "svelte";
  import { provideKomandirUiHost } from "@karatala/ui/host.ts";
  import ThemeEditor from "./ThemeEditor.svelte";
  provideKomandirUiHost({});
  onMount(() => { const root = document.documentElement; const previous = root.getAttribute("data-ui-theme"); root.setAttribute("data-ui-theme", "theme-editor"); return () => { if (previous === null) root.removeAttribute("data-ui-theme"); else root.setAttribute("data-ui-theme", previous); }; });
</script>

<p class="note">Edit Text and Fill colors to preview one theme immediately. Corners use px. The page starts with the saved review colors. Further edits stay in this page's memory. Each theme has the same basic controls, a visible popup surface and its specific controls.</p>
<div class="theme-grid">
  {#each themeExamples as example, column}
    <section aria-label={`${example.title} themes`}>
      <h2 style:grid-column={column + 1} style:grid-row={1}>{example.title}</h2>
      {#each example.palettes as palette, idx}
        <div class="theme-cell" style:grid-column={column + 1} style:grid-row={idx + 2}><ThemeEditor variant={example.variant} palette={palette.value} label={palette.label} /></div>
      {/each}
    </section>
  {/each}
</div>
<details><summary>Style settings and help</summary><p>Use Tab and Shift+Tab to see keyboard focus. Buttons show a bottom line. Number fields show one line across the minus button, value and plus button; only the value is in the Tab order. Left/Right use the small step and Up/Down the large step (1 and 10 by default).</p><p>KoMandir Dark and Light use opaque macOS 15-style colors with a blue accent. Native macOS materials can look different with desktop tinting and accessibility settings. Commander keeps its own palette.</p><p>Drag a swatch onto another swatch to copy its color, including between themes. Click a swatch to edit it. Eyedropper samples a screen color when the browser supports it; sampling changes the draft until Apply.</p><p>Drag the free area of the picker tool row to move it. Focus the tool row and use arrow keys for 10 px steps, or Shift with an arrow for 1 px steps. Apply keeps the color. Cancel or Discard restores the color at opening. Closing a changed or invalid draft asks Apply / Discard / Keep editing; Escape in that question keeps editing. Existing disabled opacity remains part of each control. The permanent popup surface stays visible; Open popup tests the interactive popup.</p><p>Theme settings own corner radii separately from colors. Set --karatala-radius-control, --karatala-radius-field, --karatala-radius-popup, --karatala-radius-menu, --karatala-radius-option and --karatala-radius-mark. Rachana defaults to 5 px controls and 4 px fields; KoMandir uses 6 px for both. Joined segment edges and round color wheels retain their functional shapes.</p><p>Both Dropdown variants use Rachana's field and compact menu-row presentation, with KoMandir's outlined chevron. Their keyboard, pointer, value and focus contracts stay with the existing implementations. The visible basic set includes actions, close, disabled and check buttons, a switch, select, text and multiline fields, number stepper, position slider, segments and an item ColorPicker. Additional sections keep variant-specific controls.</p></details>
<details><summary>What to compare</summary><p>In KoMandir dark palettes, Save and the active segment share the accent fill and white text. The check-button keeps the inactive segment surface and white text. The highlighted Dropdown option uses the accent fill and white text; its check mark still identifies the committed value. Keyboard focus uses a bottom line, including icon buttons and the color editor. Mouse hover adds text and icon glow with Rachana's glow strength. KoMandir light retains its existing color states.</p><p>Rachana text fields match the closed Dropdown surface inside and outside popups. Disabled filled buttons have a darker background. A checked box is white with an accent mark; an unchecked box follows its caption color. Expand “Resolved shared color roles” to see the trial on-accent and popup-field values. These changes are local to the theme previews and await review before adoption by packages or applications.</p></details>
<details><summary>Connection and limits</summary><pre><code>{'import "@karatala/ui-theme/rachana.css";\ndocument.documentElement.dataset.karatalaTheme = "rachana";\n\n// Keep the existing application palette and control stylesheet.\n// Shared presentation: color: var(--karatala-color-text);'}</code></pre><p>The CSS adapter is optional and does not choose a palette. The examples use source-derived color snapshots, not application settings. Musical colors, file statuses, disabled opacity, dimensions and focus policy stay with their current owners. The application roots have not yet adopted this alias layer.</p></details>

<style>
  .note { margin-block: 8px 12px; }
  .theme-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  section { display: contents; }
  .theme-cell { min-width: 0; }
  h2 { margin: 0 0 8px; font-size: 16px; font-weight: 600; }
  :global(:root:has(.theme-grid)) {
    --karatala-color-background: #15181e; --karatala-color-surface: #252b35; --karatala-color-popup: #252b35; --karatala-color-text: #e6e9ef; --karatala-color-muted: #aab3c3;
    --karatala-color-control: #353d4a; --karatala-color-control-hover: #414c5d; --karatala-color-field: #11151b; --karatala-color-accent: #58a6ff; --karatala-color-focus: #58a6ff; --karatala-color-on-accent: #15181e;
    --ui-text: #e6e9ef; --ui-text-muted: #aab3c3; --ui-segment-surface: #353d4a; --ui-field-surface: #11151b; --ui-accent: #58a6ff;
  }
  @media (max-width: 760px) { .theme-grid { display: block; } section { display: block; } }
</style>
