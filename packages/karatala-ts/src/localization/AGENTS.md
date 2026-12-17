# Localization

## Purpose

- Own one key format and one catalog loader for KoMandir, Rachana and Shravanam.

## Ownership

- `index.ts` has `formatMessage`, `translateWith`, `resolveLanguage` and `createCatalogLoader`. The format is the one KoMandir `src/localization.ts` and Rachana `src/localization/translate.ts` already use: the key is the English text, `{name}` placeholders, one JSON catalog per other language (for example `ru.json`).
- Applications own the catalogs, the reactive current language, the language setting and the `message` helper that their components call.

## Local Contracts

- No dependencies and nothing happens on import. A missing catalog entry shows the English key. A missing placeholder value stays visible as `{name}`.
- Shravanam `text(en, ru)` calls move to catalog keys with this format. That move is open work in docs/REFACTORING_PLAN_RU.md.

## Verification

- `bun test tests/localization` from packages/karatala-ts.

## Child DOX Index

- No child scopes.