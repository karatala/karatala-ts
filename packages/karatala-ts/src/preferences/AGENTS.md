# Preferences

## Purpose

- Own a typed setting with a check, a default value and a subscription.

## Ownership

- `index.ts` has `definePreference`, `PreferenceStore`, `localStorageStore` and `memoryStore`. Applications own the keys, the checks, a native bridge store if they need one, and profile files.

## Local Contracts

- Values are JSON text. An invalid stored value gives the default; an invalid new value throws and is not stored.
- `localStorageStore` never throws: when storage fails, the change stays in memory for the session. Reads return this newest change, not the old stored value. After a successful write, storage is the only source, so changes from other windows are visible.
- Nothing is read or written on import or on `definePreference`.

## Verification

- `bun test tests/preferences` from packages/karatala-ts.

## Child DOX Index

- No child scopes.