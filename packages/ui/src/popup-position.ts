/** Edges in viewport pixels, as getBoundingClientRect returns them. */
export interface PopupEdges { left: number; top: number; right: number; bottom: number }
export interface PopupSize { width: number; height: number }
export interface PopupPosition { left: number; top: number }
export type PopupSide = "top" | "bottom" | "left" | "right";
export type PopupAlign = "start" | "center" | "end";

/** The zoom of the page root. A style length is the viewport length divided by it. */
export function pageZoom(ownerDocument: Document = document): number {
  return Number.parseFloat((ownerDocument.defaultView ?? window).getComputedStyle(ownerDocument.documentElement).zoom) || 1;
}

/** The visible part of the window (without the screen keyboard and the parts hidden by a pinch zoom), less a free margin. */
export function visibleEdges(margin: number, ownerWindow: Window = window): PopupEdges {
  const viewport = ownerWindow.visualViewport;
  const left = (viewport?.offsetLeft ?? 0) + margin;
  const top = (viewport?.offsetTop ?? 0) + margin;
  return { left, top, right: left + (viewport?.width ?? ownerWindow.innerWidth) - margin * 2, bottom: top + (viewport?.height ?? ownerWindow.innerHeight) - margin * 2 };
}

/** Moves a popup inside the edges. A popup larger than the space keeps its left and top edges visible. */
export function keepInside(position: PopupPosition, size: PopupSize, edges: PopupEdges): PopupPosition {
  return { left: Math.max(edges.left, Math.min(position.left, edges.right - size.width)), top: Math.max(edges.top, Math.min(position.top, edges.bottom - size.height)) };
}

/** Places a popup beside its anchor. It goes to the other side only when its own side has too little room and the other side has more. */
export function placeBeside(anchor: PopupEdges, size: PopupSize, edges: PopupEdges, { side = "bottom", align = "start", gap = 0 }: { side?: PopupSide; align?: PopupAlign; gap?: number } = {}): PopupPosition {
  const vertical = side === "top" || side === "bottom";
  const before = vertical ? anchor.top - edges.top : anchor.left - edges.left;
  const after = vertical ? edges.bottom - anchor.bottom : edges.right - anchor.right;
  const startSide = side === "top" || side === "left";
  const own = startSide ? before : after;
  const opposite = startSide ? after : before;
  const flip = own < (vertical ? size.height : size.width) + gap && opposite > own;
  const placeBefore = startSide !== flip;
  const along = (start: number, end: number, length: number) => align === "start" ? start : align === "end" ? end - length : (start + end - length) / 2;
  const beside = (start: number, end: number, length: number) => placeBefore ? start - gap - length : end + gap;
  return keepInside(vertical
    ? { left: along(anchor.left, anchor.right, size.width), top: beside(anchor.top, anchor.bottom, size.height) }
    : { left: beside(anchor.left, anchor.right, size.width), top: along(anchor.top, anchor.bottom, size.height) }, size, edges);
}

/** Places a submenu beside its menu, at the height of the row that opened it. `overlaps` tells that no side has room, so the submenu covers the menu. */
export function placeSubmenu(menu: PopupEdges, row: PopupEdges, size: PopupSize, edges: PopupEdges): PopupPosition & { overlaps: boolean } {
  // The surfaces share one pixel, so the pointer does not leave the menu on its way to the submenu.
  const right = menu.right - 1;
  const left = menu.left + 1 - size.width;
  const fitsRight = right + size.width <= edges.right;
  const fitsLeft = left >= edges.left;
  const openRight = fitsRight || !fitsLeft && edges.right - menu.right >= menu.left - edges.left;
  return { ...keepInside({ left: openRight ? right : left, top: row.top - 4 }, size, edges), overlaps: !fitsRight && !fitsLeft };
}
