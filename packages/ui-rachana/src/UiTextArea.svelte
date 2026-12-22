<script lang="ts">
  import type { HTMLTextareaAttributes } from "svelte/elements";
  let { value = $bindable(""), input = $bindable(), rows = 4, class: className = "", ...attributes }: Omit<HTMLTextareaAttributes, "value" | "class" | "children"> & { value?: string; input?: HTMLTextAreaElement; class?: string } = $props();
</script>

<textarea {...attributes} bind:this={input} bind:value {rows} class={`ui-text-area ${className}`}></textarea>

<style>
  .ui-text-area { box-sizing: border-box; width: 100%; min-width: 0; padding: 8px; border: 0; border-bottom: 2px solid transparent; outline: none; border-radius: var(--karatala-radius-field, 4px); color: var(--ui-text, var(--karatala-color-text)); background: var(--ui-field-surface, var(--ui-control-surface, var(--karatala-color-control))); font: inherit; line-height: 1.5; resize: vertical; }
  .ui-text-area:disabled { opacity: .42; cursor: not-allowed; }
  .ui-text-area:focus-visible { outline: none; border-bottom-color: var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080)); }
</style>
