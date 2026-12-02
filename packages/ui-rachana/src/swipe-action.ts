export const swipeActionThreshold = 0.75;
export const swipeActionRevealWidth = 56;
export const swipeStartDistance = 10;
export function swipeActionProgress(startX: number, currentX: number, width: number) { return width > 0 ? Math.max(0, Math.min(1, (startX - currentX) / width)) : 0; }
export function swipeActionArmed(startX: number, currentX: number, left: number, width: number) {
  const distanceToEdge = Math.max(0, Math.min(width, startX - left));
  const distance = Math.min(width * swipeActionThreshold, Math.max(width * 0.45, distanceToEdge * 0.9));
  return width > 0 && startX - currentX >= distance;
}
export function swipeActionDirection(deltaX: number, deltaY: number) {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < swipeStartDistance) return "pending";
  if (Math.abs(deltaY) >= Math.abs(deltaX)) return "vertical";
  return deltaX < 0 ? "left" : "right";
}
