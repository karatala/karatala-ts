<script lang="ts">
  // Same key shape as the Rachana keycap: a solid edge below the key, and a press that moves the key down onto its edge. large uses the normal UI font size instead of the small one.
  // A key is always light: the text color on a dark theme, the field color on a light one. light-dark() reads the color-scheme that each application sets on the root.
  // A theme can set its own key tones in --ui-keycap-light/gray/red-surface, -edge and -text (Rachana). path shows an icon in place of the text.
  let { text, path, tone = "light", pulsing = false, large = false, disabled = false }: { text: string; path?: string; tone?: "light" | "gray" | "red"; pulsing?: boolean; large?: boolean; disabled?: boolean } = $props();
</script>

<kbd class="ui-keycap" class:gray={tone === "gray"} class:red={tone === "red"} class:pulsing class:large class:disabled aria-label={path ? text : undefined}>{#if path}<svg viewBox="0 0 24 24" width={large ? 16 : 14} height={large ? 16 : 14} fill="currentColor" aria-hidden="true"><path d={path} /></svg>{:else}{text}{/if}</kbd>

<style>
  .ui-keycap { --keycap-surface: var(--ui-keycap-light-surface, light-dark(var(--karatala-color-field, #ffffff), var(--karatala-color-text))); --keycap-text: var(--ui-keycap-light-text, light-dark(var(--karatala-color-text), var(--karatala-color-background))); --keycap-edge: var(--ui-keycap-light-edge, color-mix(in srgb, var(--keycap-surface) 55%, #000)); display: inline-flex; box-sizing: border-box; align-items: center; justify-content: center; min-width: 18px; height: 19px; padding: 1px 4px; border: 0; border-radius: 3px; color: var(--keycap-text); background: var(--keycap-surface); box-shadow: 0 4px 0 var(--keycap-edge); font: inherit; font-size: var(--ui-font-small, 11px); font-weight: var(--ui-weight-strong, 600); line-height: 1.2; text-shadow: none; }
  .large { min-width: 22px; height: 22px; font-size: var(--ui-font-normal, 12px); }
  .gray { --keycap-surface: var(--ui-keycap-gray-surface, light-dark(color-mix(in srgb, var(--karatala-color-text) 12%, var(--karatala-color-field, #ffffff)), color-mix(in srgb, var(--karatala-color-text) 72%, var(--karatala-color-background)))); --keycap-text: var(--ui-keycap-gray-text, light-dark(var(--karatala-color-text), var(--karatala-color-background))); --keycap-edge: var(--ui-keycap-gray-edge, color-mix(in srgb, var(--keycap-surface) 55%, #000)); }
  .red { --keycap-surface: var(--ui-keycap-red-surface, var(--delete, var(--karatala-color-danger, #b93d48))); --keycap-text: var(--ui-keycap-red-text, #fff); --keycap-edge: var(--ui-keycap-red-edge, color-mix(in srgb, var(--keycap-surface) 55%, #000)); }
  /* A key of a disabled control is flat and uses the disabled button roles in every tone. */
  .ui-keycap.disabled { --keycap-surface: var(--karatala-button-disabled-surface, var(--karatala-color-control)); --keycap-text: var(--karatala-button-disabled-text, var(--karatala-color-muted)); box-shadow: none; animation: none; }
  .pulsing { animation: keycap-press 3.6s ease-in-out infinite; }
  @keyframes keycap-press {
    0%, 12%, 24%, 100% { transform: translateY(0); box-shadow: 0 4px 0 var(--keycap-edge); }
    6%, 18% { transform: translateY(3px); box-shadow: 0 1px 0 var(--keycap-edge); }
  }
  @media (prefers-reduced-motion: reduce) { .pulsing { animation: none; } }
</style>