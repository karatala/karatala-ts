<script lang="ts">
  import { onDestroy } from "svelte";
  import Portal from "./internal/Portal.svelte";
  import { useKomandirUiHost } from "./host";
  import UiIcon from "./UiIcon.svelte";
  import UiButton from "./UiButton.svelte";
  import { closeGroup, groupEntries, groupKey, groupSelector, notificationState, registerNotification, unregisterNotification } from "./notification-stack.svelte.ts";
  const { message } = useKomandirUiHost();

  // tone picks the semantic background. Without it an alert is danger and a status is neutral, as before.
  // Notifications with the same group (default: the tone) show as one card stack. timeout closes the notification after that many milliseconds; mouse hover restarts it.
  let { text, role = "alert", tone, group, timeout, pending = false, link, action, onRetry, onClose }: { text: string; role?: "alert" | "status"; tone?: "neutral" | "info" | "success" | "warning" | "danger"; group?: string; timeout?: number; pending?: boolean; link?: { href: string; label: string; onOpen?(): void }; action?: { label: string; run(): void }; onRetry?(): void; onClose(): void } = $props();
  const toneName = $derived(tone ?? (role === "alert" ? "danger" : "neutral"));
  // The group is fixed when the notification opens.
  // svelte-ignore state_referenced_locally
  const key = groupKey(group ?? toneName);
  const selector = groupSelector(key);
  const id = registerNotification(key, () => onClose());
  onDestroy(() => unregisterNotification(id));

  const members = $derived(groupEntries(key));
  const count = $derived(members.length);
  const isTop = $derived(members.at(-1)?.id === id);
  const expanded = $derived(notificationState.expanded[key] === true);
  const collapsed = $derived(count > 1 && !expanded);
  const confirming = $derived(notificationState.confirming[key] === true);
  const reduceMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  let hovered = $state(false);
  $effect(() => {
    if (!timeout || hovered) return;
    const handle = setTimeout(() => onClose(), timeout);
    return () => clearTimeout(handle);
  });

  // Swipe to the left closes the notification. A short swipe returns it to its place.
  let dragX = $state(0);
  let swiped = false;
  let drag: { pointerId: number; x: number; y: number; moved: boolean } | null = null;
  function down(event: PointerEvent) {
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest("button, a"))) return;
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  }
  function move(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      drag.moved = true;
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    }
    dragX = Math.min(0, dx);
  }
  function up(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if (moved) {
      if (dragX < -80) { swiped = true; onClose(); } else dragX = 0;
      return;
    }
    if (collapsed) notificationState.expanded[key] = true;
  }
  function cancel() { drag = null; dragX = 0; }

  // Closing animation: the card moves to the side and its height goes to zero, so the next cards move up smoothly.
  function leave(node: HTMLElement) {
    const height = node.offsetHeight;
    const startX = dragX;
    const distance = swiped ? -node.offsetWidth : 48;
    return { duration: reduceMotion ? 0 : 220, css: (progress: number, rest: number) => `height:${progress * height}px; margin-block-end:${-8 * rest}px; padding-block:${progress * 10}px; opacity:${progress}; transform:translateX(${startX + rest * distance}px); overflow:hidden;` };
  }
</script>

<Portal to={selector}>
  {#if isTop && count > 1}
    <header class="ui-notification-group-header" style:order="-2147483647">
      {#if confirming}
        <span>{message("Close all {count} notifications?", { count })}</span>
        <UiButton filled={false} onclick={() => closeGroup(key)}>{message("Close all")}</UiButton>
        <UiButton filled={false} onclick={() => { notificationState.confirming[key] = false; }}>{message("Cancel")}</UiButton>
      {:else}
        <span>{message("{count} notifications", { count })}</span>
        <UiButton filled={false} onclick={() => { notificationState.expanded[key] = !expanded; }}>{expanded ? message("Collapse") : message("Show all")}</UiButton>
        <UiButton filled={false} onclick={() => { notificationState.confirming[key] = true; }}>{message("Close all")}</UiButton>
      {/if}
    </header>
  {/if}
  <aside class={`ui-notification is-${toneName}`} class:is-hidden={collapsed && !isTop} class:is-stacked={collapsed && isTop} class:has-three={count > 2} class:is-dragging={dragX !== 0} {role} style:order={-id} style:transform={dragX ? `translateX(${dragX}px)` : undefined} style:opacity={dragX ? Math.max(0.3, 1 + dragX / 300) : undefined}
    onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={cancel} onlostpointercapture={() => { if (!swiped && drag) cancel(); }} onpointerenter={() => hovered = true} onpointerleave={() => hovered = false} out:leave|global>
    <p>{text}</p>
    <div class="notification-actions">
      {#if action}
        <UiButton disabled={pending} onclick={event => { action?.run(); if (event.detail) event.currentTarget.blur(); }}>{action.label}</UiButton>
      {/if}
      {#if link}
        <a class="ui-button" href={link.href} target="_blank" rel="noopener" onclick={event => { link?.onOpen?.(); if (event.detail) event.currentTarget.blur(); }}>{link.label}</a>
      {/if}
      {#if onRetry}
        <UiButton variant="icon" filled={false} label={message("Retry")} disabled={pending} aria-busy={pending} onclick={event => { onRetry?.(); if (event.detail) event.currentTarget.blur(); }}>
          <UiIcon name="navigation.reload" class={pending ? "notification-spinner" : ""} />
        </UiButton>
      {/if}
      <UiButton variant="icon" filled={false} class="ui-close-button" label={message("Dismiss notification")} onclick={event => { onClose(); if (event.detail) event.currentTarget.blur(); }}>
        <UiIcon name="sharedControls.remove" />
      </UiButton>
    </div>
  </aside>
</Portal>

<style>
  :global(.ui-notification-stack) { position: fixed; top: 48px; right: 16px; z-index: 2400; display: flex; flex-direction: column; align-items: flex-end; gap: 12px; max-height: calc(100dvh - 64px); overflow: hidden auto; pointer-events: none; }
  :global(.ui-notification-group) { display: flex; flex-direction: column; align-items: stretch; gap: 8px; width: min(440px, calc(100vw - 32px)); }
  .ui-notification-group-header { display: flex; align-items: center; gap: 4px; min-height: 22px; padding-inline: 4px; color: var(--karatala-color-muted); font-size: var(--ui-font-small); pointer-events: auto; }
  .ui-notification-group-header > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ui-notification { --notification-tone: var(--karatala-color-danger); --notification-surface: color-mix(in srgb, var(--notification-tone) 20%, var(--karatala-color-surface)); position: relative; pointer-events: auto; touch-action: pan-y; display: flex; align-items: flex-start; gap: 8px; box-sizing: border-box; flex: none; padding: 10px; border-radius: var(--ui-corner-radius, 6px); color: var(--karatala-color-text); background: var(--notification-surface); box-shadow: var(--ui-popup-shadow); font-size: var(--ui-font-normal); line-height: 1.5; transition: transform 160ms ease-out, opacity 160ms ease-out, margin 160ms ease-out; animation: notification-enter 180ms ease-out; }
  .ui-notification.is-dragging { transition: none; }
  .ui-notification.is-hidden { display: none; }
  /* A collapsed group shows its newest card. The cards behind it show as thin rounded top edges above it, each narrower than the one in front. A click on the card opens the group. */
  .ui-notification.is-stacked { margin-block-start: 6px; cursor: pointer; }
  .ui-notification.is-stacked.has-three { margin-block-start: 12px; }
  .ui-notification.is-stacked::before, .ui-notification.is-stacked.has-three::after { position: absolute; left: 10px; right: 10px; top: -6px; height: 6px; border-radius: var(--ui-corner-radius, 6px) var(--ui-corner-radius, 6px) 0 0; background: var(--notification-surface); filter: brightness(.9); content: ""; }
  .ui-notification.is-stacked.has-three::after { left: 20px; right: 20px; top: -12px; filter: brightness(.75); }
  /* The block padding centers the first text line on the 26 px buttons, also when the text has more lines. */
  .ui-notification p { flex: 1; display: flex; align-items: center; min-width: 0; min-height: var(--notification-action-height, 26px); max-height: 30dvh; box-sizing: border-box; padding-block: calc((var(--notification-action-height, 26px) - 1lh) / 2); margin: 0; overflow: auto; overflow-wrap: anywhere; }
  .ui-notification.is-neutral { --notification-surface: var(--karatala-color-surface); }
  .ui-notification.is-info { --notification-tone: var(--karatala-color-info); }
  .ui-notification.is-success { --notification-tone: var(--karatala-color-success); }
  .ui-notification.is-warning { --notification-tone: var(--karatala-color-warning); }
  .notification-actions { display: flex; gap: 3px; }
  /* On a colored notification the text buttons are filled with the notification color, like a primary button, so they stand out from the tinted background. The text is white on all of them; the theme picks the fill colors. */
  .ui-notification:not(.is-neutral) .notification-actions :global(.ui-button.ui-button.ui-button:not(.ui-icon-button)) { color: #fff; background: var(--notification-tone); }
  .notification-actions a { flex: none; align-self: flex-start; white-space: nowrap; text-decoration: none; }
  .notification-actions :global(.notification-spinner) { animation: notification-spin 800ms linear infinite; }
  @keyframes notification-enter { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes notification-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .ui-notification, .notification-actions :global(.notification-spinner) { animation: none; transition: none; } }
</style>
