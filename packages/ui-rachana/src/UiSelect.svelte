<script lang="ts">
  import type { Snippet } from "svelte";
  import UiDropdown from "@karatala/ui/UiDropdown.svelte";

  // A thin wrapper over the shared UiDropdown. It keeps the Rachana form: <option> children, bind:value of any simple type and the native change event.
  let { label, value = $bindable(), disabled = false, toolbar = false, size, class: className = "", onchange, children }: {
    label: string;
    value: string | number | boolean;
    disabled?: boolean;
    toolbar?: boolean;
    /** A named control size of sizes.css: the height and the icon size follow it. */
    size?: "small" | "medium" | "large";
    class?: string;
    onchange?: (event: Event & { currentTarget: HTMLSelectElement }) => void;
    children: Snippet;
  } = $props();
  let select: HTMLSelectElement;
  let options = $state<{ value: string; label: string; disabled: boolean }[]>([]);
  function optionSource(node: HTMLSelectElement) {
    const read = () => { options = Array.from(node.options, option => ({ value: option.value, label: option.label, disabled: option.disabled || option.parentElement instanceof HTMLOptGroupElement && option.parentElement.disabled })); };
    read();
    const observer = new MutationObserver(read);
    observer.observe(node, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["value", "label", "disabled"] });
    return { destroy: () => observer.disconnect() };
  }
  function choose(nextValue: string) {
    if (disabled || nextValue === String(value ?? "")) return;
    select.value = nextValue;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
</script>

<span class={`ui-select ${className}`} class:is-disabled={disabled} data-hold-action>
  <UiDropdown {label} value={String(value ?? "")} placeholder={String(value ?? "")} {options} {disabled} {toolbar} {size} portalTarget=".app-shell" onChange={choose} />
  <select bind:this={select} bind:value {disabled} {onchange} use:optionSource aria-label={label} aria-hidden="true" tabindex="-1" hidden style="display: none">{@render children()}</select>
</span>

<style>
  .ui-select { display: grid; width: 100%; min-width: 0; color: var(--karatala-color-text); }
</style>
