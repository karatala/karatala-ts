import type { SurfaceView, SurfaceWidgetView } from "./runtime";
import type { SurfaceDocument, SurfaceLayoutCell } from "./surface-document";

/** One cell of the on-screen picture with the state of its widget. kind is the mouse input of the cell. */
export interface ControlSurfaceScreenCell extends SurfaceLayoutCell { kind: "button" | "fader" | "rotary" | "spacer"; state: SurfaceWidgetView | null; }
/** The on-screen picture of the device. It works with and without the device. */
export interface ControlSurfaceScreen { rows: ControlSurfaceScreenCell[][]; zones: string[]; modifiers: string[]; }

/** Joins the OSKLayout cells of a Surface with the current runtime state. Returns null when the Surface has no OSKLayout. */
export function buildControlSurfaceScreen(surface: SurfaceDocument, view: SurfaceView): ControlSurfaceScreen | null {
  if (!surface.layout.length) return null;
  return { zones: view.zones, modifiers: view.modifiers, rows: surface.layout.map(row => row.map(cell => ({ ...cell, kind: !cell.widget ? "spacer" as const : cell.valueTarget ? "fader" as const : cell.scrollTarget ? "rotary" as const : "button" as const, state: view.widgets.get(cell.valueTarget || cell.scrollTarget || cell.widget) ?? null }))) };
}
