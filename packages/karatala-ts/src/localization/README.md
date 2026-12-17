# Localization

The key is the English text. Other languages are JSON catalogs.

```ts
import { createCatalogLoader, resolveLanguage, translateWith } from "@karatala/karatala-ts/localization";

const catalogs = createCatalogLoader<"en" | "ru">({ ru: () => import("./ru.json") });
const language = resolveLanguage(storedLanguage ?? navigator.languages, ["en", "ru"], "en");
await catalogs.load(language);
translateWith(catalogs.catalog(language), "Open {name}", { name: "a.mp3" }); // "Открыть a.mp3"
```

Source: KoMandir `folder-sync/src/localization.ts` and Rachana `src/localization`. License: [LICENSE](../../LICENSE).