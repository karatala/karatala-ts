<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import UiIcon from "./UiIcon.svelte";
  let { value = $bindable(""), input = $bindable(), type = "text", path, class: className = "", ...attributes }: Omit<HTMLInputAttributes, "value" | "class" | "type"> & { value?: string; input?: HTMLInputElement; type?: "text" | "search" | "email" | "password" | "url" | "time"; path?: string; class?: string } = $props();
</script>

{#if path}<span class="ui-text-input-wrap"><span class="ui-text-input-icon"><UiIcon {path} size={16} /></span><input {...attributes} bind:this={input} bind:value {type} class={`ui-text-input has-icon ${className}`} /></span>
{:else}<input {...attributes} bind:this={input} bind:value {type} class={`ui-text-input ${className}`} />{/if}

<style>
  .ui-text-input { box-sizing: border-box; width: 100%; min-width: 0; height: var(--ui-tab-button-height, 26px); min-height: var(--ui-tab-button-height, 26px); padding: 3px 7px; border: 0; border-bottom: 2px solid transparent; outline: none; border-radius: var(--karatala-radius-field, 4px); color: var(--ui-text, var(--karatala-color-text)); background: var(--ui-field-surface, var(--ui-control-surface, var(--karatala-color-control))); font: inherit; }
  .ui-text-input:disabled { opacity: .42; cursor: not-allowed; }
  .ui-text-input:focus-visible { outline: none; border-bottom-color: var(--karatala-color-edge, color-mix(in srgb, currentColor 35%, #808080)); }
  .ui-text-input-wrap { display: inline-flex; position: relative; width: 100%; min-width: 0; }
  .ui-text-input-icon { position: absolute; inset-inline-start: 7px; top: 50%; transform: translateY(-50%); display: flex; color: var(--ui-text-muted, var(--karatala-color-muted)); pointer-events: none; }
  .ui-text-input.has-icon { padding-inline-start: 30px; }
</style>
