/** Choice rules of UiFilterSegments. An empty choice means that every kind is visible. */

/** A press keeps only this kind. A press on the only chosen kind shows every kind again. */
export function chooseOne<Value>(chosen: readonly Value[], key: Value): Value[] {
  return chosen.length === 1 && chosen[0] === key ? [] : [key];
}

/** Ctrl and a press add or remove one kind and keep the others. */
export function toggleOne<Value>(chosen: readonly Value[], key: Value): Value[] {
  return chosen.includes(key) ? chosen.filter(item => item !== key) : [...chosen, key];
}

/** A stroke over the segments. The first segment sets the action: a kind that is not chosen starts a stroke that chooses, a chosen kind starts a stroke that removes. When every kind is visible, the stroke chooses only the kinds that it passes. */
export type FilterStroke<Value> = { readonly base: readonly Value[]; readonly start: Value; readonly add: boolean; last: Value; passed: Set<Value>; moved: boolean };

export function startStroke<Value>(chosen: readonly Value[], key: Value): FilterStroke<Value> {
  return { base: chosen.slice(), start: key, add: !chosen.length || !chosen.includes(key), last: key, passed: new Set(), moved: false };
}

/** The stroke reached the segment `key`. Segments between the last one and this one count as passed, so a fast movement does not skip them. Returns the new choice, or null while the pointer stays on the first segment. */
export function extendStroke<Value>(stroke: FilterStroke<Value>, order: readonly Value[], key: Value): Value[] | null {
  if (!stroke.moved && key === stroke.start) return null;
  if (!stroke.moved) { stroke.moved = true; stroke.passed.add(stroke.start); }
  const from = order.indexOf(stroke.last), to = order.indexOf(key);
  if (from >= 0 && to >= 0) for (let idx = Math.min(from, to); idx <= Math.max(from, to); idx++) stroke.passed.add(order[idx]!);
  stroke.last = key;
  return strokeChoice(stroke, order);
}

export function strokeChoice<Value>(stroke: FilterStroke<Value>, order: readonly Value[]): Value[] {
  const base = stroke.base;
  const result = stroke.add ? [...new Set([...base, ...stroke.passed])] : base.filter(item => !stroke.passed.has(item));
  return order.filter(item => result.includes(item));
}
