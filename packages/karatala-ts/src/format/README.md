# Format

One function for sizes and one for durations.

```ts
import { formatBytes, formatDuration } from "@karatala/karatala-ts/format";

formatBytes(1536, { locale: "en" }); // "1.5 KB"
formatBytes(1234567, { locale: "ru", units: ["Б", "КБ", "МБ", "ГБ", "ТБ"] }); // "1,18 МБ"
formatDuration(65); // "01:05"
formatDuration(65, { minuteDigits: 1 }); // "1:05"
formatDuration(3725.4, { fractionDigits: 1 }); // "1:02:05.4"
```

`releaseAssetName("rachana-{tag}-linux-x64.tar.gz", "v1.0.0")` gives the file name of a release asset; unsafe characters of the tag become a hyphen.

Source: KoMandir table size columns and Shravanam `src/playback.ts`. License: [LICENSE](../../LICENSE).