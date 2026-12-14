<script lang="ts">
  // size sets the indicator in px; inline drops the 64 px block area so it fits in a text line or a busy button (KoMandir tree/scan and Shravanam InlineSpinner sizes are 12 to 16 px).
  // tone picks the color: accent (default), current text color or muted. kind picks the animation: a turning ring (spin) or three fading dots (dots).
  let { label, size = 28, inline = false, tone = "accent", kind = "spin", class: className = "" }: { label: string; size?: number; inline?: boolean; tone?: "accent" | "current" | "muted"; kind?: "spin" | "dots"; class?: string } = $props();
</script>

<div class="ui-loading {className}" class:is-inline={inline} class:is-current={tone === "current"} class:is-muted={tone === "muted"} role="status" aria-label={label} aria-busy="true">
  {#if kind === "dots"}
    <svg class="is-dots" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="6" cy="16" r="3.5" fill="currentColor" /><circle cx="16" cy="16" r="3.5" fill="currentColor" /><circle cx="26" cy="16" r="3.5" fill="currentColor" />
    </svg>
  {:else}
    <svg class="is-spin" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width={size < 20 ? 4 : 3} stroke-linecap="round" stroke-dasharray="56 20" />
    </svg>
  {/if}
</div>

<style>
  .ui-loading { display: grid; place-items: center; min-height: 64px; height: 100%; min-width: 0; color: var(--ui-accent-fill, currentColor); }
  .ui-loading.is-inline { display: inline-flex; align-items: center; justify-content: center; flex: none; min-height: 0; height: auto; vertical-align: middle; }
  .ui-loading.is-current { color: currentColor; }
  .ui-loading.is-muted { color: var(--ui-text-muted, currentColor); }
  .is-spin { animation: loading-spin 800ms linear infinite; }
  .is-dots circle { animation: loading-dot 1s ease-in-out infinite; }
  .is-dots circle:nth-child(2) { animation-delay: 160ms; }
  .is-dots circle:nth-child(3) { animation-delay: 320ms; }
  @keyframes loading-spin { to { transform: rotate(360deg); } }
  @keyframes loading-dot { 0%, 80%, 100% { opacity: .25; } 40% { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .is-spin, .is-dots circle { animation: none; } }
</style>