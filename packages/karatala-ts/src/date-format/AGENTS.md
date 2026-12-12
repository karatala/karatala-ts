# Date format

## Purpose

- Own the common date and time pattern used by KoMandir, Rachana and Shravanam.

## Ownership

- `src/index.ts` compiles patterns with the variables YYYY, MM, MMM, DD, HH, hh, ii, ss and A, renders muted parts in parentheses, and shortens date parts that match the current day. It came from KoMandir `src/file-date.ts`.
- Applications own the stored setting, the settings field, translations of DATE_FORMAT_ERROR and the reactive current day.

## Local Contracts

- The default is `YYYY MMM DD HH:ii(:ss)`. `formatDateTime` hides the current year by default, so it shows `Jul 16 11:52:02` this year and `2025 Jul 16 11:52:02` for an older date.
- Keep pattern syntax and validation identical in all consumers. Do not add locale-dependent defaults.
- Runtime code has no dependencies and does nothing on import. Month names use built-in English and Russian tables and Intl for other languages.

## Verification

- `bun test tests/date-format` from packages/karatala-ts checks the default, custom variables, invalid patterns and shortening.

## Child DOX Index

- No child scopes.