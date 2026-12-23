# Toolbar cells

A toolbar is a grid with one or more lines. The user puts a button into any cell and empty cells stay empty.

```ts
import { settleToolbarCells } from "@karatala/karatala-ts/toolbar-cells";

// "copy" was dropped on the place of "back". It takes the place, and "back" goes to the next free one.
settleToolbarCells([{ key: "back", line: 1, place: 1, along: 1, across: 1 }, { key: "copy", line: 1, place: 1, along: 1, across: 1 }], 2, ["copy"]);
```

Source: Rachana `src/toolbar-cells.ts` and KoMandir `toolbarGrid`. License: [LICENSE](../../LICENSE).
