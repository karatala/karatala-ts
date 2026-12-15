// One tooltip delay for all applications: the time the pointer rests on a control before its tooltip opens. Applications keep the chosen value in their own settings.
export const DEFAULT_TOOLTIP_DELAY = 500;
export const TOOLTIP_DELAY_OPTIONS: readonly number[] = Array.from({ length: 20 }, (unused, idx) => (idx + 1) * 100);
export function isTooltipDelay(value: number): boolean { return Number.isInteger(value) && value >= 100 && value <= 2000 && value % 100 === 0; }