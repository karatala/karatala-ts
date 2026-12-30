import type { WindowGeometry } from "./host";

export interface DialogWorkarea { x: number; y: number; width: number; height: number; inset: number; }
export function logicalDialogWorkarea(viewport: { left: number; top: number; width: number; height: number }, scale: number, origin = { x: 0, y: 0 }): DialogWorkarea {
  return { x: (viewport.left - origin.x) / scale, y: (viewport.top - origin.y) / scale, width: viewport.width / scale, height: viewport.height / scale, inset: 12 / scale };
}

/** The geometry that the window wants without the limits of the workarea. A window as tall as its content follows the content. */
/**
 * A window with a text field on a narrow screen, when the application opts in (data-ui-field-popups-top on the root element): at the top of the workarea under the safe area,
 * in the full width between the gutters, as high as its content and not higher than the visible part above the on-screen keyboard; its content scrolls inside.
 */
export const fieldTopWidth = 600;
export function fieldTopGeometry(area: DialogWorkarea, safeTop: number, contentHeight: number): WindowGeometry {
  const top = area.y + safeTop + area.inset, room = Math.max(1, area.y + area.height - area.inset - top);
  return { x: area.x + area.inset, y: top, width: Math.max(1, area.width - area.inset * 2), height: Math.min(room, contentHeight) };
}

export function wantedDialogGeometry(next: WindowGeometry, previousContentLimit: number, contentLimit: number): WindowGeometry {
  return { ...next, height: next.height >= previousContentLimit - 1 ? contentLimit : Math.min(next.height, contentLimit) };
}

/**
 * `portraitHeight`, only on a narrow portrait screen: the largest part of the workarea height that the window takes, for example 0.85.
 * The window stays as tall as its content up to that part, and its first place can start higher than the lower half. Without it the first place is the lower half.
 * `portraitBottom`: the window keeps its bottom edge at the bottom of the workarea, so a shorter content makes it lower, not shorter from below.
 */
export function fitDialogGeometry(next: WindowGeometry, area: DialogWorkarea, limits: { minimumWidth: number; maximumWidth: number; chromeHeight: number; contentHeight: number; portraitInitial: boolean; portraitHeight?: number; portraitBottom?: boolean }): WindowGeometry {
  const maximumWidth = Math.max(1, Math.min(area.width - area.inset * 2, limits.maximumWidth));
  const width = Math.min(Math.max(limits.minimumWidth, next.width), maximumWidth);
  const cap = limits.portraitHeight ? Math.max(1, area.height * limits.portraitHeight - area.inset) : Infinity;
  const top = area.y + (!limits.portraitInitial ? area.inset : limits.portraitHeight ? area.height - area.inset - cap : area.height / 2);
  const room = Math.max(1, area.y + area.height - top - area.inset);
  const height = Math.min(Math.max(next.height, limits.chromeHeight), limits.contentHeight, room, cap);
  return { width, height, x: Math.max(area.x + area.inset, Math.min(next.x, area.x + area.width - width - area.inset)), y: limits.portraitBottom ? area.y + area.height - height - area.inset : Math.max(top, Math.min(next.y, area.y + area.height - height - area.inset)) };
}
