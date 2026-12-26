import type { WindowGeometry } from "./host";

export interface DialogWorkarea { x: number; y: number; width: number; height: number; inset: number; }
export function logicalDialogWorkarea(viewport: { left: number; top: number; width: number; height: number }, scale: number, origin = { x: 0, y: 0 }): DialogWorkarea {
  return { x: (viewport.left - origin.x) / scale, y: (viewport.top - origin.y) / scale, width: viewport.width / scale, height: viewport.height / scale, inset: 12 / scale };
}

/** The geometry that the window wants without the limits of the workarea. A window as tall as its content follows the content. */
export function wantedDialogGeometry(next: WindowGeometry, previousContentLimit: number, contentLimit: number): WindowGeometry {
  return { ...next, height: next.height >= previousContentLimit - 1 ? contentLimit : Math.min(next.height, contentLimit) };
}

/** `fullHeight`: the first place of a window on a narrow portrait screen takes the full height of the workarea, not its lower half. */
export function fitDialogGeometry(next: WindowGeometry, area: DialogWorkarea, limits: { minimumWidth: number; maximumWidth: number; chromeHeight: number; contentHeight: number; portraitInitial: boolean; fullHeight?: boolean }): WindowGeometry {
  const maximumWidth = Math.max(1, Math.min(area.width - area.inset * 2, limits.maximumWidth));
  const width = Math.min(Math.max(limits.minimumWidth, next.width), maximumWidth);
  const full = limits.portraitInitial && !!limits.fullHeight;
  const top = area.y + (limits.portraitInitial && !full ? area.height / 2 : area.inset);
  const room = Math.max(1, area.y + area.height - top - area.inset);
  const height = full ? room : Math.min(Math.max(next.height, limits.chromeHeight), limits.contentHeight, room);
  return { width, height, x: Math.max(area.x + area.inset, Math.min(next.x, area.x + area.width - width - area.inset)), y: Math.max(top, Math.min(next.y, area.y + area.height - height - area.inset)) };
}
