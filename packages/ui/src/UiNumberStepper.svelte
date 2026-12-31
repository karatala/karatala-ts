<!-- The shared number field for KoMandir, Rachana and the color picker. It is the only place that may render a native number input; use it instead of input type=number. -->
<script lang="ts">
  import { onMount, onDestroy, tick } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import UiButton from "./UiButton.svelte";
  import { hasEscapePriorityOwner } from "./escape-priority.ts";
  import { controlNumber, stepDecimalPlaces } from "./control-number.ts";
  import { useKomandirUiHost } from "./host";
  type Field = Pick<HTMLInputAttributes, "required" | "readonly" | "oninput" | "onchange"> & { "data-dialog-autofocus"?: boolean };
  let { value = $bindable(), min, max, label, step = 1, largeStep, editable = true, allowFractionalInput = false, decimalPlaces, disabled = false, placeholder, suffix, normalize, onchange, field, translate, size }: {
    value?: number; min?: number; max?: number; label: string; step?: number; largeStep?: number; editable?: boolean; allowFractionalInput?: boolean; decimalPlaces?: number; disabled?: boolean; placeholder?: string; suffix?: string | ((value: number) => string); normalize?: (value: number, previous: number) => number; onchange?: (value: number) => void; field?: Field; /** Host translation; defaults to the KoMandir UI host. */ translate?: (text: string, values?: Record<string, string | number>) => string; /** A named control size of sizes.css: the height and the icon size follow it. */ size?: "small" | "medium" | "large";
  } = $props();
  const host = useKomandirUiHost();
  const message = $derived(translate ?? host.message);
  let mobile = $state(false);
  onMount(() => {
    const pointer = window.matchMedia("(pointer: coarse)");
    const update = () => { mobile = pointer.matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1; };
    update();
    pointer.addEventListener("change", update);
    return () => pointer.removeEventListener("change", update);
  });
  let control = $state<HTMLDivElement>();
  let input = $state<HTMLInputElement>();
  let draft = $state<number | null>(null);
  const displayed = $derived(draft ?? value ?? NaN);
  const precision = $derived(decimalPlaces ?? (allowFractionalInput ? 2 : stepDecimalPlaces(step)));
  const displayedText = $derived(field && decimalPlaces === undefined ? Number.isFinite(displayed) ? String(displayed) : "" : controlNumber(displayed, precision));
  const shownText = $derived(draft !== null || placeholder === undefined || field ? displayedText : "");
  const lower = $derived(min ?? -Infinity);
  const upper = $derived(max ?? Infinity);
  const locked = $derived(disabled || !!field?.readonly);
  const suffixText = $derived(typeof suffix === "function" ? draft !== null || placeholder === undefined ? suffix(displayed) : undefined : suffix);
  let pending: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The text that Enter already accepted. The browser also sends change for it.
  let entered: string | undefined;
  function cancel() {
    clearTimeout(timer); timer = undefined; pending = undefined; draft = null;
  }
  function publish() {
    clearTimeout(timer); timer = undefined;
    const next = pending;
    pending = undefined;
    if (next !== undefined && !locked && (next !== value || placeholder !== undefined)) {
      if (field && input) {
        input.value = String(next);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      } else { value = next; onchange?.(next); }
    }
    draft = null;
  }
  function propose(next: number, defer = true) {
    const normalized = normalize?.(next, drag?.value ?? displayed) ?? next;
    draft = normalized;
    pending = normalized;
    clearTimeout(timer);
    if (defer) timer = setTimeout(publish, 160);
  }
  function outside(event: PointerEvent) {
    if (pending !== undefined && event.target instanceof Node && !control?.contains(event.target)) publish();
  }
  function keyDown(event: KeyboardEvent) {
    if (event.defaultPrevented) return;
    const target = event.target;
    if (!locked && target instanceof HTMLElement && control?.contains(target) && (target === input || target.classList.contains("stepper-value")) && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      const direction = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 1;
      const amount = event.key === "ArrowLeft" || event.key === "ArrowRight" ? step : largeStep ?? step * 10;
      const current = target instanceof HTMLInputElement && Number.isFinite(target.valueAsNumber) ? target.valueAsNumber : displayed;
      const next = Math.max(lower, Math.min(upper, Number(((Number.isFinite(current) ? current : 0) + direction * amount).toFixed(6))));
      propose(next, !field);
      if (field) publish();
      return;
    }
    if (event.key === "Escape" && (drag || pending !== undefined)) {
      if (hasEscapePriorityOwner(control?.ownerDocument ?? document)) return;
      event.preventDefault(); cancelInteraction(); return;
    }
    // The event continues, so Escape also closes a popup around the field as before.
    if (!field && input && event.target === input && event.key === "Escape") input.value = shownText;
    if (!field && input && event.target === input && event.key === "Enter") { commitInput(input); entered = input.value; }
    if (pending === undefined) return;
    if (!control?.contains(event.target as Node) || ["Enter", "Tab"].includes(event.key) || (event.ctrlKey || event.metaKey) && ["z", "y"].includes(event.key.toLowerCase())) publish();
  }
  onDestroy(cancelInteraction);
  $effect(() => { if (locked) cancelInteraction(); });
  function buttonValue(direction: number) {
    if (!Number.isFinite(displayed)) return Math.max(lower, Math.min(upper, 0));
    const next = displayed + direction * step;
    if (!allowFractionalInput) return Math.max(lower, Math.min(upper, Number(next.toFixed(6))));
    const snapped = Math.max(Math.ceil(lower / step), Math.min(Math.floor(upper / step), Math.round(next / step))) * step;
    return Number.isFinite(snapped) ? Number(snapped.toFixed(6)) : Math.max(lower, Math.min(upper, next));
  }
  function stepValue(direction: number) {
    propose(buttonValue(direction), !field);
    if (field) publish();
  }
  let drag: { pointerId: number; target: HTMLElement; startX: number; value: number; moved: boolean } | null = null;
  function dragStart(event: PointerEvent) {
    if (locked || event.button !== 0 || drag) return;
    clearTimeout(timer);
    const target = event.currentTarget as HTMLElement;
    drag = { pointerId: event.pointerId, target, startX: event.clientX, value: Number.isFinite(displayed) ? displayed : buttonValue(1), moved: false };
    target.setPointerCapture(event.pointerId);
  }
  function dragMove(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = (event.clientX - drag.startX) / (Number.parseFloat(getComputedStyle(document.documentElement).zoom) || 1);
    if (!drag.moved && Math.abs(distance) < 5) return;
    drag.moved = true;
    event.preventDefault();
    const next = Math.max(lower, Math.min(upper, Number((drag.value + Math.round(distance / 5) * step).toFixed(6))));
    if (next !== displayed) propose(next, false);
  }
  function dragEnd(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const moved = drag.moved;
    drag = null;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
    if (moved) { publish(); target.blur(); }
    else if (pending !== undefined) timer = setTimeout(publish, 160);
  }
  function cancelDrag(event?: PointerEvent) {
    const gesture = drag;
    if (!gesture || event && gesture.pointerId !== event.pointerId) return;
    drag = null;
    cancel();
    if (gesture.target.hasPointerCapture(gesture.pointerId)) gesture.target.releasePointerCapture(gesture.pointerId);
  }
  function cancelInteraction() { cancelDrag(); cancel(); }
  // Window listeners are added from the element, so the stepper also works in hosts that bundle Svelte without <svelte:window> support for this file.
  $effect(() => {
    const view = control?.ownerDocument.defaultView;
    if (!view) return;
    view.addEventListener("pointerdown", outside, true);
    view.addEventListener("keydown", keyDown, true);
    view.addEventListener("blur", cancelInteraction);
    return () => { view.removeEventListener("pointerdown", outside, true); view.removeEventListener("keydown", keyDown, true); view.removeEventListener("blur", cancelInteraction); };
  });
  function edit(event: Event & { currentTarget: HTMLInputElement }) {
    entered = undefined;
    if (field?.oninput) field.oninput(event);
    else if (field && !field.onchange) {
      const number = event.currentTarget.valueAsNumber;
      value = Number.isNaN(number) ? undefined : number;
    }
  }
  function change(event: Event & { currentTarget: HTMLInputElement }) {
    if (field) { field.onchange?.(event); return; }
    if (event.currentTarget.value !== entered) commitInput(event.currentTarget);
    entered = undefined;
  }
  function commitInput(target: HTMLInputElement) {
    const number = target.valueAsNumber;
    // With bind:value only, an emptied field clears the optional value, as a native number input does.
    if (target.value === "" && !target.validity.badInput && placeholder === undefined && !onchange) { cancel(); value = undefined; return; }
    const next = Number.isFinite(number) ? Math.max(lower, Math.min(upper, Number((allowFractionalInput ? number : Math.round(number / step) * step).toFixed(6)))) : value ?? NaN;
    target.value = placeholder !== undefined && !Number.isFinite(number) ? "" : controlNumber(next, precision);
    if (Number.isFinite(number) && (next !== value || placeholder !== undefined)) {
      // Publish at once: the click of the next button must already see the typed number.
      propose(next, false); publish();
      const text = target.value;
      void tick().then(() => { if (target.value === text) target.value = shownText; });
    }
  }
</script>


{#snippet unit()}
  {#if suffixText}
    <span class="stepper-suffix" aria-hidden="true">{suffixText}</span>
  {/if}
{/snippet}

<div bind:this={control} class={`ui-number-stepper ${size ? `ui-size-${size}` : ""}`} class:is-form-field={!!field} role="group" aria-label={label}>
  <UiButton tabindex={-1} class="ui-number-step" aria-label={message("Decrease {value1}", { value1: label })} disabled={locked || displayed <= lower} onclick={() => stepValue(-1)}>−</UiButton>
  {#if field || editable && !mobile}
    <div class="stepper-center">
      <input bind:this={input} {...field} class="ui-number-stepper-input" data-hold-action type="number" value={shownText} {placeholder} {disabled} {min} {max} step={allowFractionalInput ? "any" : step} aria-label={label} onpointerdown={dragStart} onpointermove={dragMove} onpointerup={dragEnd} onpointercancel={cancelDrag} onlostpointercapture={cancelDrag} oninput={edit} onchange={change} />
    </div>
    {@render unit()}
  {:else}
    <div data-hold-action class="stepper-value" tabindex={disabled ? -1 : 0} role="spinbutton" aria-label={label} aria-valuenow={Number.isFinite(displayed) ? displayed : undefined} aria-valuemin={min} aria-valuemax={max} aria-disabled={disabled} aria-readonly={locked} onpointerdown={dragStart} onpointermove={dragMove} onpointerup={dragEnd} onpointercancel={cancelDrag} onlostpointercapture={cancelDrag}>
      <span class="stepper-value-text">{draft !== null || placeholder === undefined ? displayedText : placeholder}</span>
      {@render unit()}
    </div>
  {/if}
  <UiButton tabindex={-1} class="ui-number-step" aria-label={message("Increase {value1}", { value1: label })} disabled={locked || displayed >= upper} onclick={() => stepValue(1)}>+</UiButton>
</div>

<style>
  .ui-number-stepper { position: relative; display: inline-flex; align-items: center; min-width: 108px; max-width: 100%; height: var(--ui-tab-button-height, 26px); background: var(--karatala-color-field); border-radius: var(--karatala-radius-field, 4px); overflow: hidden; }
  /* One focus line for the whole control, the same 2 px edge-color line as a focused text field, while the field or a step button has keyboard focus. */
  .ui-number-stepper:has(:focus-visible)::after { position: absolute; inset: 0; z-index: 2; box-sizing: border-box; border-bottom: 2px solid var(--karatala-color-edge); border-radius: inherit; content: ""; pointer-events: none; }
  .ui-number-stepper.is-form-field { min-width: min(100%, 84px); }
  .ui-number-stepper input { box-sizing: border-box; border: 0; border-bottom: 2px solid transparent; outline: none; }
  .ui-number-stepper input:focus-visible { outline: none; }
  :global(.ui-number-stepper .ui-button.ui-button.ui-button.ui-number-step) { flex: 0 0 var(--ui-tab-button-height, 26px); width: var(--ui-tab-button-height, 26px); min-width: var(--ui-tab-button-height, 26px); height: var(--ui-tab-button-height, 26px); min-height: var(--ui-tab-button-height, 26px); padding: 2px; color: var(--karatala-color-text); font: inherit; border: 0; border-radius: 0; background: transparent; box-shadow: none; transform: none; }
  :global(.ui-number-stepper .ui-button.ui-button.ui-button.ui-number-step:disabled) { opacity: .4; }
  /* A disabled stepper also fades its value and unit, like its step buttons. Name the children: :has(...) > * makes the browser check every new page element. */
  .ui-number-stepper:has(.ui-number-stepper-input:disabled, .stepper-value[aria-disabled="true"]) > :global(:is(.stepper-center, .stepper-suffix, .stepper-value)) { opacity: .4; }
  /* The − and + buttons have no surface: they never rise or get a background; on mouse hover the sign glows in its own color. */
  :global(.ui-number-stepper .ui-button.ui-button.ui-button.ui-number-step:is(:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *), :active, :focus)) { background: transparent; box-shadow: none; transform: none; }
  :global(.ui-number-stepper .ui-button.ui-button.ui-button.ui-number-step:hover:where(:root:not([data-ui-hover]) *, [data-ui-hover="true"] *):not(:disabled)) { text-shadow: 0 0 4px color-mix(in srgb, currentColor 80%, transparent); }
  :global(:root .ui-number-stepper.ui-number-stepper.ui-number-stepper input.ui-number-stepper-input.ui-number-stepper-input.ui-number-stepper-input) { box-shadow: none; box-sizing: border-box; flex: 1 1 36px; width: 36px; min-width: 0; height: 26px; min-height: 0; margin: 0; padding: 2px; text-align: center; font-variant-numeric: tabular-nums; color: var(--karatala-color-text); appearance: textfield; background: transparent; border: 0; border-bottom: 2px solid transparent; border-radius: 0; }
  :global(:root .ui-number-stepper.ui-number-stepper.ui-number-stepper input.ui-number-stepper-input.ui-number-stepper-input.ui-number-stepper-input:focus-visible) { outline: none; border-bottom-color: transparent; }
  .stepper-center { position: relative; display: flex; flex: 1 1 56px; min-width: 0; height: var(--ui-tab-button-height, 26px); }
  .stepper-arrow { position: absolute; top: 50%; transform: translateY(-50%); pointer-events: none; color: var(--karatala-color-muted); font-size: 8px; line-height: 1; }
  .is-left { left: 3px; }
  .is-right { right: 3px; }
  input, .stepper-value { touch-action: none; cursor: ew-resize; user-select: none; }
  .stepper-value { display: flex; box-sizing: border-box; align-items: center; flex: 1 1 56px; min-width: 0; height: var(--ui-tab-button-height, 26px); padding: 0 0 0 2px; color: var(--karatala-color-text); font-variant-numeric: tabular-nums; }
  .stepper-value:focus-visible { outline: none; }
  .stepper-value-text { flex: 1; min-width: 0; text-align: center; }
  .stepper-suffix { display: flex; flex: 0 0 auto; align-items: center; padding-right: 5px; }
  input::-webkit-inner-spin-button, input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
</style>
