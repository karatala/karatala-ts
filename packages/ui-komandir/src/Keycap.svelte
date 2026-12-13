<script lang="ts">
  // Same key shape as the Rachana keycap: a solid edge below the key, and a press that moves the key down onto its edge. large uses the normal UI font size instead of the small one.
  let { text, tone = "light", pulsing = false, large = false }: { text: string; tone?: "light" | "gray" | "red"; pulsing?: boolean; large?: boolean } = $props();
</script>

<kbd class="ui-keycap" class:gray={tone === "gray"} class:red={tone === "red"} class:pulsing class:large>{text}</kbd>

<style>
  .ui-keycap { --keycap-surface: var(--karatala-color-text, var(--theme-workbench-foreground)); --keycap-text: var(--karatala-color-background, var(--theme-workbench-background)); --keycap-edge: color-mix(in srgb, var(--keycap-surface) 55%, #000); display: inline-flex; box-sizing: border-box; align-items: center; justify-content: center; min-width: 18px; height: 19px; padding: 1px 4px; border: 0; border-radius: 3px; color: var(--keycap-text); background: var(--keycap-surface); box-shadow: 0 4px 0 var(--keycap-edge); font: inherit; font-size: var(--ui-font-small, 11px); font-weight: var(--ui-weight-strong); line-height: 1.2; text-shadow: none; }
  .large { min-width: 22px; height: 22px; font-size: var(--ui-font-normal, 12px); }
  .gray { --keycap-surface: color-mix(in srgb, var(--karatala-color-text, var(--theme-workbench-foreground)) 72%, var(--karatala-color-background, var(--theme-workbench-background))); }
  .red { --keycap-surface: var(--delete); --keycap-text: #fff; }
  .pulsing { animation: keycap-press 3.6s ease-in-out infinite; }
  @keyframes keycap-press {
    0%, 12%, 24%, 100% { transform: translateY(0); box-shadow: 0 4px 0 var(--keycap-edge); }
    6%, 18% { transform: translateY(3px); box-shadow: 0 1px 0 var(--keycap-edge); }
  }
  @media (prefers-reduced-motion: reduce) { .pulsing { animation: none; } }
</style>