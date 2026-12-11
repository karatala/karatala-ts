# Date format

One date and time pattern for all karatala applications.

```ts
import { DEFAULT_DATE_FORMAT, formatDateTime, isDateFormat } from "@karatala/date-format";

formatDateTime(Date.now()); // "2026-07-16 11:52:02"
formatDateTime(Date.now(), "DD MMM YYYY HH:ii", "ru"); // "16 июл 2026 11:52"
```

| Variable | Meaning |
| --- | --- |
| YYYY | year |
| MM / MMM | month number / short month name |
| DD | day |
| HH / hh | hour 00-23 / 01-12 (hh needs A) |
| ii | minutes |
| ss | seconds |
| A | AM or PM |

Text in parentheses is muted, for example `HH:ii(:ss)`. A pattern with only a date part gets ` HH:ii(:ss)`. `renderDate` returns muted parts and can hide the year, month and day that match today, as KoMandir tables do. `formatDateTime` returns the full text and uses the default when a pattern is invalid.

Source: KoMandir `folder-sync/src/file-date.ts`. License: [LICENSE](LICENSE).