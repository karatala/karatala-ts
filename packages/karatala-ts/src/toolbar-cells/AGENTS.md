# Toolbar cells

## Purpose

- Own the placement of toolbar items in cells for the KoMandir ribbon and the Rachana custom toolbars.

## Ownership

- `settleToolbarCells` gives each item a free place: a requested free place is kept, a priority item (the dragged button, and the one it changes places with) comes first, and the others go forward along their line. Empty cells stay empty.
- `groupCellSize` gives the size of joined buttons in cells.
- Applications own the commands, the item sizes, the saved format and the drawing. Do not add application types here.

## Local Contracts

- No dependencies, no DOM, and nothing happens on import. Lines and places start at 1.
- A caller that gives `limit` must leave room for all items of a line.

## Verification

- `bun test tests/toolbar-cells` from packages/karatala-ts.

## Child DOX Index

- No child scopes.
