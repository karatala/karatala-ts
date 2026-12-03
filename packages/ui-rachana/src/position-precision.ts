export interface PositionPrecision {
  label: string;
  formatValue: (value: number) => string;
  span?: number;
  cancelLabel?: string;
  coarseLabel?: string;
  applyLabel?: string;
  openOnPress?: boolean;
  presentation?: "dialog" | "overlay";
  rulerUnits?: "seconds";
  markers?: readonly PositionPrecisionMarker[];
}

export interface PositionPrecisionMarker {
  id: string;
  time: number;
  end?: number;
  label: string;
  color: string;
  icon?: string;
}

export interface PositionWindow { min: number; max: number; }
export interface PrecisionBounds { left: number; right: number; top: number; bottom: number; }
export const precisionHoldDelay = 450;
export const precisionMoveThreshold = 8;
export function insidePrecisionCancel(clientX: number, clientY: number, bounds: PrecisionBounds) { return bounds.right > bounds.left && bounds.bottom > bounds.top && clientX >= bounds.left && clientX <= bounds.right && clientY >= bounds.top && clientY <= bounds.bottom; }

export function snapPosition(value: number, min: number, max: number, step: number) {
  if (value <= min) return min;
  if (value >= max) return max;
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

function positionPercent(value: number, range: PositionWindow) {
  return Math.max(0, Math.min(100, (value - range.min) / (range.max - range.min) * 100));
}

export function timeRulerTicks(range: PositionWindow) {
  const duration = range.max - range.min;
  if (!Number.isFinite(duration) || duration <= 0) return [];
  const baseStep = duration > 3600 ? 600 : duration >= 60 ? 60 : duration >= 5 ? 1 : 0.2;
  const step = baseStep * Math.max(1, Math.ceil(duration / (baseStep * 60)));
  const majorEvery = step >= 600 ? 6 : 5;
  const first = Math.ceil(range.min / step);
  const count = Math.floor(range.max / step) - first + 1;
  return Array.from({ length: Math.min(count, 61) }, (_, index) => {
    const tick = first + index;
    return { position: positionPercent(tick * step, range), major: tick % majorEvery === 0 };
  });
}

type PrecisionMarkPosition = { marker: PositionPrecisionMarker; from: number; to: number };
export function precisionMarkPositions(markers: readonly PositionPrecisionMarker[], range: PositionWindow, fine: boolean) {
  if (range.max <= range.min) return [];
  const density = fine ? 60 : 90;
  const positions = new Map<number, PrecisionMarkPosition>();
  for (const marker of markers) {
    if (!Number.isFinite(marker.time) || marker.time > range.max) continue;
    const end = marker.end !== undefined && Number.isFinite(marker.end) ? Math.max(marker.time, marker.end) : marker.time;
    if (end < range.min) continue;
    const from = positionPercent(marker.time, range);
    const to = positionPercent(end, range);
    const cell = Math.round(from / 100 * density);
    const previous = positions.get(cell);
    if (previous && (previous.marker.label || !marker.label) && (previous.from === previous.to || from !== to)) continue;
    positions.set(cell, { marker, from, to });
  }
  return [...positions.values()];
}

export function closestPrecisionMark(positions: readonly PrecisionMarkPosition[], value: number) {
  let closest: PositionPrecisionMarker | undefined;
  let distance = Infinity;
  for (const { marker } of positions) {
    if (!marker.label) continue;
    const candidate = Math.abs(marker.time - value);
    if (candidate < distance) { closest = marker; distance = candidate; }
  }
  return closest;
}

export function precisePositionAtPointer(clientX: number, startX: number, initial: number, width: number, range: PositionWindow, min: number, max: number, step: number) {
  if (width <= 0 || max <= min) return initial;
  const next = initial + (clientX - startX) / width * (range.max - range.min);
  return Math.max(range.min, Math.min(range.max, snapPosition(next, min, max, step)));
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
  const width = panel.right - panel.left;
  const left = Math.max(viewport.left, Math.min((anchor.left + anchor.right - width) / 2, viewport.right - width));
  const top = panel.top + (anchor.top + anchor.bottom - coarse.top - coarse.bottom) / 2;
  return {
    left,
    top: Math.max(viewport.top, Math.min(top, viewport.bottom - (panel.bottom - panel.top))),
    trackLeft: Math.max(0, anchor.left - left),
    trackWidth: Math.max(0, Math.min(anchor.right, left + width) - Math.max(anchor.left, left)),
  };
}

export function rangePointerTrack(left: number, width: number, thumbInset: number) {
  const inset = Math.min(Math.max(0, thumbInset), width / 2);
  return { left: left + inset, width: width - 2 * inset };
}

export function positionAtRangePress(clientX: number, track: { left: number; width: number }, range: PositionWindow, value: number, min: number, max: number, step: number, thumbInset: number) {
  if (track.width <= 0 || range.max <= range.min) return value;
  const thumbX = track.left + track.width * (value - range.min) / (range.max - range.min);
  if (Math.abs(clientX - thumbX) <= thumbInset) return value;
  return precisePositionAtPointer(clientX, track.left, range.min, track.width, range, min, max, step);
}
