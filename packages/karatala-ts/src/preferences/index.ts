/** Where preference values are kept: localStorage, a native bridge or memory. Values are JSON text. */
export interface PreferenceStore {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
}

export interface Preference<Value> {
  readonly key: string;
  get(): Value;
  /** Stores a value. A value that `parse` does not accept throws and is not stored. */
  set(value: Value): void;
  reset(): void;
  /** Calls the listener with each new value. Returns the function that stops the subscription. */
  subscribe(listener: (value: Value) => void): () => void;
}

export interface PreferenceDefinition<Value> {
  defaultValue: Value;
  /** Returns the checked value, or undefined when the stored value is invalid. Then the default is used. */
  parse(value: unknown): Value | undefined;
}

/** A store that never fails: storage errors (private mode, full quota) leave the value only in memory. */
export function localStorageStore(storage: () => Storage | undefined = () => globalThis.localStorage): PreferenceStore {
  const memory = new Map<string, string>();
  return {
    read(key) { try { return storage()?.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; } },
    write(key, value) { memory.set(key, value); try { storage()?.setItem(key, value); } catch { /* The memory copy keeps the value for this session. */ } },
    remove(key) { memory.delete(key); try { storage()?.removeItem(key); } catch { /* Nothing to remove. */ } },
  };
}

export function memoryStore(): PreferenceStore {
  const values = new Map<string, string>();
  return { read: key => values.get(key) ?? null, write: (key, value) => { values.set(key, value); }, remove: key => { values.delete(key); } };
}

/** A typed preference with a check, a default value and a subscription. Nothing is read until get() is called. */
export function definePreference<Value>(store: PreferenceStore, key: string, definition: PreferenceDefinition<Value>): Preference<Value> {
  const listeners = new Set<(value: Value) => void>();
  const read = (): Value => {
    const text = store.read(key);
    if (text === null) return definition.defaultValue;
    try { return definition.parse(JSON.parse(text)) ?? definition.defaultValue; }
    catch { return definition.defaultValue; }
  };
  const notify = (): void => { const value = read(); for (const listener of [...listeners]) listener(value); };
  return {
    key,
    get: read,
    set(value) {
      if (definition.parse(value) === undefined) throw new Error(`The value ${JSON.stringify(value)} for the setting "${key}" is invalid. Use a value of the same kind as ${JSON.stringify(definition.defaultValue)}.`);
      store.write(key, JSON.stringify(value));
      notify();
    },
    reset() { store.remove(key); notify(); },
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}
