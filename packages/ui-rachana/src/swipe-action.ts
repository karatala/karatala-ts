export const swipeActionThreshold = 0.75;
export const swipeStartDistance = 10;
export function swipeActionProgress(startX: number, currentX: number, width: number) { return width > 0 ? Math.max(0, Math.min(1, (startX - currentX) / width)) : 0; }
export function swipeActionDirection(deltaX: number, deltaY: number) {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < swipeStartDistance) return "pending";
  if (Math.abs(deltaY) >= Math.abs(deltaX)) return "vertical";
  return deltaX < 0 ? "left" : "right";
}
