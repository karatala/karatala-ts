# DOM input

## Contract

`releasePointerFocus(event: PointerEvent): void` takes the event's currentTarget. If it is an ambient HTMLElement, it schedules a frame on its owner window and blurs it only if it still has focus. It returns no disposer. Call it on the same pointer action used by the original consumer; it does not decide which application shortcuts should run.

`installHoverInput(ownerWindow: Window): () => void` saves the document root's `data-ui-hover` value and starts with `false`. Capture/passive pointerover, pointermove and pointerdown listeners enable hover for mouse and disable it for touch/pen. Other pointer types do not change the value. Window blur disables hover. Disposal removes all four listeners and restores the original attribute. Use one owner per document.

`suppressNativeContextMenu(ownerDocument: Document): () => void` calls preventDefault on contextmenu events outside editable text, so the browser or WebView page menu (Back, Reload, Inspect) never opens. Text fields keep the system edit menu. Application handlers still receive the event. `isEditableTextTarget` is the shared check.

```ts
import { installHoverInput, releasePointerFocus } from "@karatala/karatala-ts/dom-input";

const disposeHover = installHoverInput(window);
// Attach releasePointerFocus to the existing pointer-up action.
// Call disposeHover when this document's application owner is destroyed.
```

The consumer supplies DOM types and compiles the TypeScript source. No runtime package dependencies, native imports, storage, network calls or import-time actions exist. The ambient HTMLElement check is preserved; cross-realm focus is not a newly supported feature. The scheduled focus frame has no explicit cancellation. Overlapping hover owners are not supported.

## Source and license

Transferred without behavior changes from Rachana revision `fea615c72a42d074b35bfd68e3e0f6be934c8417`:

- `src/frontend/ui/pointer-focus.ts`
- `src/frontend/ui/hover-input.ts`
- `tests/frontend/ui/hover-input.test.ts` (only its implementation import changed)

Repository: https://github.com/karatala/Komprohit.git. The functions also match Shravanam revision `d49965fe0f74f2f7f5186ac876a17737c1789f62`, `src/pointer-input.ts`, apart from comments and whitespace. Source license text is retained in [LICENSE](../../LICENSE); the shared repository has the same GPL v3 text. Existing notices in copied files are preserved.

## Status

- ✅ Implementation and existing hover checks extracted.
- ✅ Source equality inspected; this is not a runtime test.
- ✅ M01 was delivered in 794f096 and connected to Rachana and Shravanam. Their pinned submodules and package dependencies own the exact source selection.
- ✅ Authorized dependency validation and the two transferred hover tests passed. Consumer focus and hover-style checks passed; application plans own their browser results.
- [ ] Native touch/pen, WebView and cross-platform acceptance remain consumer work. Do not infer those results from source equality or memory checks.
