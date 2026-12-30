# Encryption

Encrypts application data with a key that comes from the person's own password. It uses only Web Crypto (`crypto.subtle` and `crypto.getRandomValues`), so the same code runs in a browser, in Bun and in an Android WebView. It has no dependencies and no cipher code of its own.

```ts
import { createKeyEnvelope, openWithPassword, openWithRecoveryKey, changePassword, resetPassword, encryptBytes, decryptBytes, createEncryptionStream, createDecryptionStream, EncryptionError } from "@karatala/karatala-ts/encryption";

// Turn encryption on. Save `envelope` (146 bytes). Show `recoveryKey` one time and do not save it.
const { envelope, recoveryKey, dataKey } = await createKeyEnvelope(password);

// Each start of the application.
try { dataKey = await openWithPassword(envelope, password); }
catch (error) { if (error instanceof EncryptionError && error.code === "wrong-password") askAgain(); else throw error; }

// One small item. The context is the place of the item.
const stored = await encryptBytes(dataKey, new TextEncoder().encode(JSON.stringify(settings)), "settings.json");
const settingsBytes = await decryptBytes(dataKey, stored, "settings.json");

// A large file.
await file.stream().pipeThrough(createEncryptionStream(dataKey, "media/track-7.opus")).pipeTo(writable);
```

## How it works

- One random 256-bit **data key** encrypts all data. It never leaves the runtime: the application gets a `CryptoKey` that cannot be exported. The one exception is `openWithPasswordForDevice`, for an application that keeps the key in the protected storage of the operating system.
- The **key file** (key envelope) holds the data key two times: locked by the password and locked by a random **recovery key**. The key file has no secret that is readable without one of them, so it can be stored beside the data and in copies.
- `changePassword` and `resetPassword` (for a forgotten password, with the recovery key) make a new key file. The data key stays the same, so no data is written again. An old copy of the key file still opens with the old password. If the old password is known to another person, the application must also make a new data key and encrypt all data again; the module has no function for that.
- The password is normalized with Unicode NFKC before use, so the same password typed on different keyboards gives the same key (for example the one character `ﬁ` and the two characters `fi`). An empty password is refused. The module does not judge password strength.
- Password to key: PBKDF2-HMAC-SHA-256, 600 000 iterations by default, random 16-byte salt. A key file with fewer than 100 000 or more than 10 000 000 iterations is refused, so a changed file cannot make guessing cheap or stall the application.
- Argon2id resists password guessing better than PBKDF2, because each guess also needs much memory. Web Crypto and Windows CNG do not have Argon2id, and this module must not carry its own implementation. The key file has a method number, so Argon2id can be added later as method 2 and old key files stay readable.
- Data: AES-256-GCM. Each record or chunk has an authentication tag. A changed bit, a cut file, a removed or moved chunk, a wrong key and a wrong context all give the error `data-damaged`.
- Each chunked item has its own random key, which is stored in the item, locked by the data key. So the size and the number of chunks do not wear the data key.
- Limit for one data key: about 4 000 000 000 encryptions (records and chunked items together, each new save counts). Above this count the chance that two encryptions use the same random nonce is no longer negligible.

## Functions

| Function | Result |
| --- | --- |
| `createKeyEnvelope(password, { iterations? })` | `{ envelope, recoveryKey, dataKey }` |
| `openWithPassword(envelope, password)` | data key |
| `openWithPasswordForDevice(envelope, password)` | `{ dataKey, raw }`; `raw` is the 32 bytes of the key, only for the protected storage of the operating system |
| `importDataKey(raw)` | data key from these bytes |
| `openWithRecoveryKey(envelope, recoveryKey)` | data key |
| `changePassword(envelope, currentPassword, newPassword, { iterations? })` | new envelope |
| `resetPassword(envelope, recoveryKey, newPassword, { iterations? })` | new envelope |
| `encryptBytes(dataKey, bytes, context)` / `decryptBytes(dataKey, encrypted, context)` | one small item, 33 bytes larger than the data |
| `encryptChunkedBytes(dataKey, bytes, context, { chunkSize? })` / `decryptChunkedBytes(dataKey, encrypted, context)` | large data in memory; 69 bytes and 16 bytes for each chunk larger than the data |
| `createEncryptionStream(dataKey, context, { chunkSize? })` / `createDecryptionStream(dataKey, context)` | `TransformStream` with the same chunked format |
| `formatRecoveryKey(bytes)` / `parseRecoveryKey(text)` | recovery key text and its 32 bytes |
| `readEncryptedKind(bytes)` | `"key-envelope"`, `"record"`, `"chunked"` or `null` |

`EncryptionError.code` is one of: `empty-password`, `wrong-password` (wrong password or changed key file - AES-GCM cannot tell which), `wrong-recovery-key`, `recovery-key-text` (typing mistake, found before any decryption), `key-file-format`, `data-format` (not written by this module, or the start is missing), `unsupported-format` (newer version or unknown password method), `data-damaged`, `parameter`. The application shows its own translated text for each code. No message has a password, a key or data.

A decryption stream gives each chunk after its tag is checked, but only the end of the stream proves that nothing is missing. When the stream ends with an error, discard what was already written.

## What the application does

- It keeps the key file (for example with `atomic-write`), asks for the password, and keeps the `CryptoKey` only in memory.
- It shows the recovery key one time and asks the person to write it down.
- It selects a stable, unique context for each item: a record identifier or a relative file name. An item that is renamed must be encrypted again with the new context.
- **Turning encryption off** is an application action: open the data key with the password, decrypt each item and write it as plain data, then remove the key file last. **Turning it on** is the opposite, with the key file saved first. `readEncryptedKind` tells if one file is already encrypted, so a pass that was interrupted can continue. It looks only at the first 4 bytes; use it for files that the application owns.

## Byte layout, format version 1

This section is complete: a second implementation (for example AutoHotkey with Windows CNG `bcrypt.dll`) can be written from it. All numbers are unsigned and big-endian. `AES-GCM(key, nonce, aad, data)` means AES-256-GCM with a 12-byte nonce and a 16-byte tag; its output is the ciphertext (same length as the data) and then the tag. Text is UTF-8 without a byte-order mark and without an end zero.

### Key file (key envelope), 146 bytes

| Offset | Length | Content |
| --- | --- | --- |
| 0 | 4 | ASCII `KTKE` (4B 54 4B 45) |
| 4 | 1 | Format version, 1 |
| 5 | 1 | Password method, 1 = PBKDF2-HMAC-SHA-256 |
| 6 | 4 | Iteration count, 100 000 to 10 000 000 |
| 10 | 16 | Salt |
| 26 | 12 | Password nonce |
| 38 | 48 | `AES-GCM(password key, password nonce, aad = bytes 0-25, data key)`: 32 bytes and tag |
| 86 | 12 | Recovery nonce |
| 98 | 48 | `AES-GCM(recovery key, recovery nonce, aad = bytes 0-4, data key)`: 32 bytes and tag |

- Password key = PBKDF2-HMAC-SHA-256(password = UTF-8 bytes of the NFKC-normalized password, salt, iteration count), 32 bytes of output.
- The recovery key is 32 random bytes, used directly as the AES-256 key.
- A reader refuses any other length, start, version, method or an iteration count outside the range, before it derives a key.
- The password part authenticates the whole header. The recovery part authenticates only bytes 0-4, so a password change (new salt, new count) keeps bytes 86-145 unchanged.

### Recovery key text

1. Take the 32 key bytes and add the first 2 bytes of SHA-256(key bytes): 34 bytes, 272 bits.
2. Add 3 zero bits at the end: 275 bits.
3. Read 5 bits at a time from the first bit (most significant first) and write one character of `0123456789ABCDEFGHJKMNPQRSTVWXYZ` (Crockford base32) for each value: 55 characters.
4. Write groups of 5 characters with `-` between them: 11 groups.

A reader ignores spaces, hyphens and letter case, reads `O` as `0` and `I` and `L` as `1`, and refuses any other character, another length, non-zero end bits and a wrong check value.

### Record (one small item)

| Offset | Length | Content |
| --- | --- | --- |
| 0 | 4 | ASCII `KTKR` |
| 4 | 1 | Format version, 1 |
| 5 | 12 | Random nonce |
| 17 | data length + 16 | `AES-GCM(data key, nonce, aad = bytes 0-4 then the context text, data)` |

### Chunked data (large item or stream)

| Offset | Length | Content |
| --- | --- | --- |
| 0 | 4 | ASCII `KTKS` |
| 4 | 1 | Format version, 1 |
| 5 | 4 | Chunk size in bytes of data, 16 to 4 194 304, default 65 536 |
| 9 | 12 | Random key nonce |
| 21 | 48 | `AES-GCM(data key, key nonce, aad = bytes 0-8 then the context text, item key)`: 32 bytes and tag |
| 69 | ... | Chunks, one after another |

- The item key is 32 random bytes, new for each encryption of an item.
- The data is cut into chunks of exactly the chunk size. Only the last chunk can be shorter. Empty data has one chunk with no data. When the data length is a multiple of the chunk size, the last chunk is full; no empty chunk follows it.
- Chunk number `n` (the first is 0) is `AES-GCM(item key, nonce = 8 zero bytes then n as 4 bytes, aad = one byte, chunk data)`. The one byte is 1 for the last chunk and 0 for each other chunk.
- A stored chunk has the chunk size + 16 bytes; the last has 16 to chunk size + 16 bytes. A reader takes a chunk as "not last" only when more bytes follow it, and takes the rest as the last chunk.
- At most 4 294 967 296 chunks.

### Known answers

[`tests/encryption/vectors.json`](../../tests/encryption/vectors.json) has fixed inputs and outputs: two published answers (PBKDF2 from RFC 7914, AES-GCM test case 14), a password key, a recovery key text, a complete key file, a record and chunked data of three chunks. The file was made with `node:crypto`, not with this module, and the tests build it again with `node:crypto` and open it with the module. A second implementation is correct when it opens `keyEnvelope.envelopeHex` with the password and with the recovery text, and decrypts `record.recordHex` and `chunked.chunkedHex` to the given plain bytes.

Source: new code for karatala-ts, 2026-12-18. License: [LICENSE](../../LICENSE).
