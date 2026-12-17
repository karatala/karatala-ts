/** The key of a message is its English text, for example "Open {name}". A catalog maps it to the text in another language. */
export type Catalog = Readonly<Record<string, string>>;
export type MessageParams = Readonly<Record<string, number | string>>;

/** Replaces {name} placeholders. A placeholder without a value stays as it is, so a missing value is visible. */
export function formatMessage(source: string, params: MessageParams = {}): string {
  return source.replace(/\{(\w+)\}/g, (placeholder, name: string) => Object.hasOwn(params, name) ? String(params[name]) : placeholder);
}

/** Translates with a catalog. Without a catalog entry the English key is used. */
export function translateWith(catalog: Catalog | undefined, source: string, params?: MessageParams): string {
  return formatMessage(catalog && Object.hasOwn(catalog, source) ? catalog[source]! : source, params);
}

/** Returns the first supported language from a stored value or a list of preferred languages such as navigator.languages ("ru-RU" gives "ru"). */
export function resolveLanguage<Language extends string>(preferred: string | readonly string[] | null | undefined, supported: readonly Language[], fallback: Language): Language {
  const values = typeof preferred === "string" ? [preferred] : preferred ?? [];
  for (const value of values) {
    const base = value.toLowerCase().split(/[-_]/, 1)[0];
    const match = supported.find(language => language.toLowerCase() === value.toLowerCase() || language.toLowerCase() === base);
    if (match) return match;
  }
  return fallback;
}

export type CatalogSource = () => Promise<Catalog | { default: Catalog }>;

/**
 * Loads each language catalog once, for example `{ ru: () => import("./ru.json") }`. The source language has no catalog.
 * A failed load can be tried again. `catalog` returns undefined until the language is loaded.
 */
export function createCatalogLoader<Language extends string>(sources: Partial<Record<Language, CatalogSource>>) {
  const loaded = new Map<Language, Catalog>();
  const pending = new Map<Language, Promise<void>>();
  return {
    catalog(language: Language): Catalog | undefined { return loaded.get(language); },
    load(language: Language): Promise<void> {
      const source = sources[language];
      if (!source || loaded.has(language)) return Promise.resolve();
      let request = pending.get(language);
      if (!request) {
        request = source().then(module => { loaded.set(language, "default" in module && typeof module.default === "object" ? module.default as Catalog : module as Catalog); }).finally(() => pending.delete(language));
        pending.set(language, request);
      }
      return request;
    },
  };
}
