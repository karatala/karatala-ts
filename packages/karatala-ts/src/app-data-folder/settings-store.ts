export type SettingValues = Record<string, string>;

/** Settings of one profile in memory. Several changes in a short time give one write; flush writes at once. */
export function createSettingsStore(options: { values: SettingValues; write: (values: SettingValues) => Promise<unknown>; onerror: (error: unknown) => void; delayMs?: number }) {
  let values = { ...options.values };
  let dirty = false;
  let writing: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  function cancelTimer() { if (timer !== null) { clearTimeout(timer); timer = null; } }
  function save() {
    dirty = true;
    timer ??= setTimeout(() => { timer = null; void flush().catch(options.onerror); }, options.delayMs ?? 300);
  }
  function flush(): Promise<void> {
    cancelTimer();
    if (writing) return writing.then(() => flush());
    if (!dirty) return Promise.resolve();
    writing = (async () => {
      while (dirty) {
        dirty = false;
        try { await options.write({ ...values }); }
        catch (error) { dirty = true; throw error; }
      }
    })().finally(() => { writing = null; });
    return writing;
  }
  return {
    getItem(key: string) { return Object.hasOwn(values, key) ? values[key]! : null; },
    setItem(key: string, value: string) { if (Object.hasOwn(values, key) && values[key] === String(value)) return; values[key] = String(value); save(); },
    removeItem(key: string) { if (!Object.hasOwn(values, key)) return; delete values[key]; save(); },
    all(): SettingValues { return { ...values }; },
    /** Replaces all values. The write waits for the usual delay; call flush to write now. */
    replace(next: SettingValues) {
      const keys = Object.keys(next);
      if (keys.length === Object.keys(values).length && keys.every(key => Object.hasOwn(values, key) && values[key] === next[key])) return;
      values = { ...next };
      save();
    },
    /** Marks unchanged values for writing, for example when the profile has no settings file yet. */
    touch() { dirty = true; },
    flush,
    /** Starts a waiting write now and stops the timer. */
    dispose() { if (timer !== null) void flush().catch(() => {}); },
  };
}
export type SettingsStore = ReturnType<typeof createSettingsStore>;