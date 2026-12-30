# Encryption

## Purpose

- Own the encryption of application data with a key from the person's password: the key file, the recovery key text and the formats of encrypted records and chunked data.

## Ownership

- `index.ts` has `createKeyEnvelope`, `openWithPassword`, `openWithPasswordForDevice`, `importDataKey`, `openWithRecoveryKey`, `changePassword`, `resetPassword`, `encryptBytes`, `decryptBytes`, `encryptChunkedBytes`, `decryptChunkedBytes`, `createEncryptionStream`, `createDecryptionStream`, `formatRecoveryKey`, `parseRecoveryKey`, `readEncryptedKind` and `EncryptionError`. It is new code, not a transfer from an application.
- `README.md` owns the byte layout of format version 1. `tests/encryption/vectors.json` owns the known answers. A second implementation (Haribol, AutoHotkey with Windows CNG) is written from these two files.
- Applications own where the key file is stored, the password and recovery screens, translated error text, the context of each item, when the key is in memory, and the pass that encrypts or decrypts all data when the person turns encryption on or off.

## Local Contracts

- Only `globalThis.crypto.subtle` and `crypto.getRandomValues`. No Node or Bun API, no dependency and no cipher code in this module. Only algorithms that exist in Web Crypto and in Windows CNG: PBKDF2-HMAC-SHA-256, AES-256-GCM, SHA-256.
- Format version 1 never changes. A change of layout, authenticated data, limits or text alphabet is a new version number or a new password method number, with new known answers. Readers keep the old versions.
- The data key is a `CryptoKey` that cannot be exported. Raw key bytes exist only inside one function call and are set to zero after it. `openWithPasswordForDevice` is the one exception, for "remember on this device": the application gives the bytes only to the protected storage of the operating system and sets them to zero. JavaScript cannot guarantee that no copy stays in memory.
- `changePassword` takes the current password, not the data key: a key that cannot be exported cannot be wrapped again. This is the reason for the difference from the first sketch `changePassword(envelope, dataKey, newPassword)`.
- No message, error or log has a password, a key, a recovery key or data. An error for a wrong character in a recovery key shows only that one character.
- The iteration limits (100 000 to 10 000 000) apply to reading and to writing. Tests use 100 000 for speed; there is no lower test value and no switch that removes the limit.
- A failed AES-GCM tag gives one error. The module does not guess between "wrong key", "wrong context" and "changed bytes".
- Nothing happens on import.

## Verification

- `bun test tests/encryption` from packages/karatala-ts: round trips, wrong password and recovery key, each key file field changed, cut, moved and repeated chunks, limits, and the known answers built a second time with `node:crypto`.
- Checked in Bun and one time in Deno (2026-12-18). [ ] Not checked in a browser or an Android WebView.

## Child DOX Index

- No child scopes.
