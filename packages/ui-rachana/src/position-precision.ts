export interface PositionPrecision {
  label: string;
  formatValue: (value: number) => string;
  span?: number;
  cancelLabel?: string;
  coarseLabel?: string;
  applyLabel?: string;
  openOnPress?: boolean;
  presentation?: "dialog" | "overlay";
}

export interface PositionWindow { min: number; max: number; }
export interface PrecisionBounds { left: number; right: number; top: number; bottom: number; }
export const precisionHoldDelay = 450;
export const precisionMoveThreshold = 8;
export function insidePrecisionCancel(clientX: number, clientY: number, bounds: PrecisionBounds) { return bounds.right > bounds.left && bounds.bottom > bounds.top && clientX >= bounds.left && clientX <= bounds.right && clientY >= bounds.top && clientY <= bounds.bottom; }

export function snapPosition(value: number, min: number, max: number, step: number) {
  return Math.max(min, Math.min(max, Number((min + Math.round((value - min) / step) * step).toPrecision(15))));
}

export function positionAtPointer(clientX: number, left: number, width: number, min: number, max: number, step: number) {
  if (width <= 0 || max <= min) return min;
  return snapPosition(min + (clientX - left) / width * (max - min), min, max, step);
}

export function precisionWindow(value: number, min: number, max: number, requestedSpan = 30): PositionWindow {
  const span = Math.min(max - min, Number.isFinite(requestedSpan) && requestedSpan > 0 ? requestedSpan : 30);
  const start = Math.max(min, Math.min(max - span, value - span / 2));
  return { min: start, max: start + span };
}

export function precisePositionAtPointer(clientX: number, startX: number, initial: number, width: number, range: PositionWindow, min: number, max: number, step: number) {
  if (width <= 0 || max <= min) return initial;
  const next = initial + (clientX - startX) / width * (range.max - range.min);
  return snapPosition(Math.max(range.min, Math.min(range.max, next)), min, max, step);
}

export function placePrecisionOverlay(anchor: PrecisionBounds, size: { width: number; height: number }, viewport: PrecisionBounds, gap: number, preferBelow: boolean) {
  const spaceBelow = viewport.bottom - anchor.bottom - gap, spaceAbove = anchor.top - viewport.top - gap;
  const belowFits = spaceBelow >= size.height, aboveFits = spaceAbove >= size.height;
  const below = preferBelow ? belowFits || !aboveFits && spaceBelow > spaceAbove : !aboveFits && (belowFits || spaceBelow > spaceAbove);
  return {
    left: Math.max(viewport.left, Math.min((anchor.left + anchor.right - size.width) / 2, viewport.right - size.width)),
    top: Math.max(viewport.top, Math.min(below ? anchor.bottom + gap : anchor.top - size.height - gap, viewport.bottom - size.height)),
    side: below ? "bottom" as const : "top" as const,
  };
}

export function alignPrecisionOverlay(anchor: PrecisionBounds, panel: PrecisionBounds, coarse: PrecisionBounds, viewport: PrecisionBounds) {
  const left = panel.left + (anchor.left + anchor.right - coarse.left - coarse.right) / 2;
  const top = panel.top + (anchor.top + anchor.bottom - coarse.top - coarse.bottom) / 2;
  return {
    left: Math.max(viewport.left, Math.min(left, viewport.right - (panel.right - panel.left))),
    top: Math.max(viewport.top, Math.min(top, viewport.bottom - (panel.bottom - panel.top))),
  };
}
