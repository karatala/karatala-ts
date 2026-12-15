import { getContext, setContext } from "svelte";

// A container that draws one surface for its buttons (a joined button group) tells UiButton about it, so an icon-only button inside it is filled and works as a key instead of a ghost icon. Overlays reset it, because a popup is not part of the group surface.
// Symbol.for gives the same key when an application has two installed copies of this package (one nested under ui-rachana).
const buttonSurfaceKey = Symbol.for("karatala.ui-button-surface");

export function provideButtonSurface(hasSurface: boolean): void { setContext(buttonSurfaceKey, hasSurface); }

export function hasButtonSurface(): boolean { return getContext<boolean | undefined>(buttonSurfaceKey) === true; }
