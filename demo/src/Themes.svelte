<script lang="ts">
  import { themeExamples } from "./theme-examples";
</script>

<p class="note">All six palettes use real controls and memory values. Open a palette on its own page to leave browser comments directly on its controls.</p>
<div class="theme-grid">
  {#each themeExamples as example}
    <section aria-label={`${example.title} themes`}>
      <h2>{example.title}</h2>
      {#each example.palettes as palette}
        <article class="theme-example">
          <div class="theme-heading"><h3>{palette.label}</h3><a href={`/theme-preview/${example.variant}?palette=${palette.value}`} target="_blank" rel="noopener">Open for comments ↗</a></div>
          <iframe title={`${example.variant} ${palette.value} theme example`} src={`/theme-preview/${example.variant}?palette=${palette.value}&compact=1`}></iframe>
        </article>
      {/each}
    </section>
  {/each}
</div>
<details><summary>Style settings</summary><p>Theme settings own corner radii separately from colors. Set --karatala-radius-control, --karatala-radius-field, --karatala-radius-popup, --karatala-radius-menu, --karatala-radius-option and --karatala-radius-mark. Rachana defaults to 5 px controls and 4 px fields; KoMandir uses 6 px for both. Joined segment edges and round color wheels retain their functional shapes.</p><p>Both Dropdown variants now use Rachana's field and compact menu-row presentation, with KoMandir's outlined chevron. Their keyboard, pointer, value and focus contracts stay with the existing implementations.</p></details>
<details><summary>What to compare</summary><p>In KoMandir dark palettes, Save and the active segment share the accent fill and white text. The check-button keeps the inactive segment surface and white text. The highlighted Dropdown option uses the accent fill and white text; its check mark still identifies the committed value. Keyboard focus uses a bottom line, including icon buttons and the color editor. Mouse hover adds text and icon glow with Rachana's glow strength. KoMandir light retains its existing color states.</p><p>Rachana text fields match the closed Dropdown surface inside and outside popups. Disabled filled buttons have a darker background. A checked box is white with an accent mark; an unchecked box follows its caption color. Expand “Resolved shared color roles” to see the trial on-accent and popup-field values. These changes are local to the theme previews and await review before adoption by packages or applications.</p></details>
<details><summary>Connection and limits</summary><pre><code>{'import "@karatala/ui-theme/rachana.css";\ndocument.documentElement.dataset.karatalaTheme = "rachana";\n\n// Keep the existing application palette and control stylesheet.\n// Shared presentation: color: var(--karatala-color-text);'}</code></pre><p>The CSS adapter is optional and does not choose a palette. The examples use source-derived color snapshots, not application settings. Musical colors, file statuses, disabled opacity, dimensions and focus policy stay with their current owners. The application roots have not yet adopted this alias layer.</p></details>

<style>
  .note { margin-block: 8px 12px; }
  .theme-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  section { min-width: 0; }
  h2 { margin: 0 0 8px; font-size: 16px; font-weight: 600; }
  .theme-example { min-width: 0; margin-bottom: 10px; }
  .theme-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 24px; font-size: 11px; }
  h3 { margin: 0; font-size: 12px; font-weight: 500; }
  iframe { height: 218px; }
  @media (max-width: 760px) { .theme-grid { grid-template-columns: 1fr; } }
</style>
