/** Password-based encryption of application data. Only Web Crypto: PBKDF2-HMAC-SHA-256 and AES-256-GCM. The byte layouts are in README.md. */

export type EncryptionErrorCode = "empty-password" | "wrong-password" | "wrong-recovery-key" | "recovery-key-text" | "key-file-format" | "data-format" | "unsupported-format" | "data-damaged" | "parameter";

/** Applications select their translated text by `code`. The message is simple English for a log or a fallback. It never contains a password, a key or data. */
export class EncryptionError extends Error {
  constructor(readonly code: EncryptionErrorCode, message: string) {
    super(message);
    this.name = "EncryptionError";
  }
}

/** The AES-256-GCM key that encrypts application data. It cannot be exported from the runtime. */
export type DataKey = CryptoKey;

export const DEFAULT_ITERATIONS = 600_000;
export const MINIMUM_ITERATIONS = 100_000;
export const MAXIMUM_ITERATIONS = 10_000_000;
export const DEFAULT_CHUNK_SIZE = 65_536;
export const MINIMUM_CHUNK_SIZE = 16;
export const MAXIMUM_CHUNK_SIZE = 4_194_304;
export const KEY_ENVELOPE_LENGTH = 146;
export const RECOVERY_KEY_EXAMPLE = "ABCDE-FGHJK-MNPQR-STVWX-YZ012-34567-89ABC-DEFGH-JKMNP-QRSTV-WXYZ0";

type Bytes = Uint8Array<ArrayBuffer>;

const FORMAT_VERSION = 1;
const KDF_PBKDF2_SHA256 = 1;
const KEY_LENGTH = 32;
const SALT_LENGTH = 16;
const NONCE_LENGTH = 12;
const TAG_LENGTH = 16;
const WRAPPED_LENGTH = KEY_LENGTH + TAG_LENGTH;
const ENVELOPE_HEADER_LENGTH = 26;
const MAGIC_LENGTH = 5;
const RECORD_HEADER_LENGTH = MAGIC_LENGTH + NONCE_LENGTH;
const STREAM_FIXED_LENGTH = MAGIC_LENGTH + 4;
const STREAM_HEADER_LENGTH = STREAM_FIXED_LENGTH + NONCE_LENGTH + WRAPPED_LENGTH;
const RECOVERY_CHECK_LENGTH = 2;
const RECOVERY_TEXT_LENGTH = 55;
const RECOVERY_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const encoder = new TextEncoder();
const KEY_ENVELOPE_MAGIC = encoder.encode("KTKE");
const RECORD_MAGIC = encoder.encode("KTKR");
const STREAM_MAGIC = encoder.encode("KTKS");

function fail(code: EncryptionErrorCode, message: string): never {
  throw new EncryptionError(code, message);
}

function join(...parts: Uint8Array[]): Bytes {
  const result = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}

function randomBytes(length: number): Bytes {
  return globalThis.crypto.getRandomValues(new Uint8Array(length));
}

function startsWith(bytes: Uint8Array, magic: Uint8Array) {
  return bytes.length >= magic.length && magic.every((value, idx) => bytes[idx] === value);
}

/** Makes the data key from the 32 bytes that `openWithPasswordForDevice` gave and the protected storage of the operating system kept. The caller sets the bytes to zero. */
export async function importDataKey(raw: Uint8Array): Promise<DataKey> {
  if (raw.length !== KEY_LENGTH) fail("parameter", `The data key has ${raw.length} bytes. It must have ${KEY_LENGTH} bytes.`);
  return importAesKey(raw);
}

function importAesKey(raw: Uint8Array): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey("raw", raw as Bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function seal(key: CryptoKey, nonce: Uint8Array, authenticated: Uint8Array, data: Uint8Array): Promise<Bytes> {
  return new Uint8Array(await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce as Bytes, additionalData: authenticated as Bytes, tagLength: 128 }, key, data as Bytes));
}

/** Returns null when the authentication tag does not match: a wrong key, wrong authenticated data or changed bytes. */
async function unseal(key: CryptoKey, nonce: Uint8Array, authenticated: Uint8Array, data: Uint8Array): Promise<Bytes | null> {
  try { return new Uint8Array(await globalThis.crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce as Bytes, additionalData: authenticated as Bytes, tagLength: 128 }, key, data as Bytes)); }
  catch { return null; }
}

function checkIterations(iterations: number) {
  if (!Number.isInteger(iterations) || iterations < MINIMUM_ITERATIONS || iterations > MAXIMUM_ITERATIONS) fail("parameter", `The iteration count ${iterations} is not accepted. Use a whole number from ${MINIMUM_ITERATIONS} to ${MAXIMUM_ITERATIONS}, for example ${DEFAULT_ITERATIONS}.`);
}

async function derivePasswordKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const text = password.normalize("NFKC");
  if (!text) fail("empty-password", "The password is empty. Type a password, for example four words that only you know.");
  const material = await globalThis.crypto.subtle.importKey("raw", encoder.encode(text), "PBKDF2", false, ["deriveKey"]);
  return globalThis.crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt as Bytes, iterations }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function recoveryCheck(key: Uint8Array): Promise<Bytes> {
  return new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", key as Bytes)).slice(0, RECOVERY_CHECK_LENGTH);
}

/** Writes 32 key bytes as 11 groups of 5 characters. The last characters hold a 2-byte check value that finds typing mistakes. */
export async function formatRecoveryKey(key: Uint8Array): Promise<string> {
  if (key.length !== KEY_LENGTH) fail("parameter", `The recovery key has ${key.length} bytes. It must have ${KEY_LENGTH} bytes.`);
  const bytes = join(key, await recoveryCheck(key));
  let text = "";
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) { bits -= 5; text += RECOVERY_ALPHABET[(buffer >> bits) & 31]; }
    buffer &= (1 << bits) - 1;
  }
  text += RECOVERY_ALPHABET[(buffer << (5 - bits)) & 31];
  bytes.fill(0);
  return text.match(/.{5}/g)!.join("-");
}

/** Reads the text that formatRecoveryKey made. Spaces, hyphens and letter case do not matter; O is read as 0, I and L as 1. A typing mistake stops here, before any decryption. */
export async function parseRecoveryKey(text: string): Promise<Uint8Array> {
  const characters = text.toUpperCase().replace(/[\s-]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (characters.length !== RECOVERY_TEXT_LENGTH) fail("recovery-key-text", `The recovery key has ${characters.length} characters. It must have ${RECOVERY_TEXT_LENGTH} letters and digits in 11 groups, for example ${RECOVERY_KEY_EXAMPLE}. Type all groups from your written copy.`);
  const bytes = new Uint8Array(KEY_LENGTH + RECOVERY_CHECK_LENGTH);
  let buffer = 0;
  let bits = 0;
  let offset = 0;
  for (const character of characters) {
    const value = RECOVERY_ALPHABET.indexOf(character);
    if (value < 0) fail("recovery-key-text", `The recovery key has the character "${character}", which is not used. A recovery key has only digits and the letters A-Z without U, for example ${RECOVERY_KEY_EXAMPLE}. Compare it with your written copy.`);
    buffer = (buffer << 5) | value;
    bits += 5;
    if (bits >= 8) { bits -= 8; bytes[offset] = (buffer >> bits) & 255; offset += 1; buffer &= (1 << bits) - 1; }
  }
  const key = bytes.slice(0, KEY_LENGTH);
  const check = await recoveryCheck(key);
  const correct = buffer === 0 && check.every((value, idx) => bytes[KEY_LENGTH + idx] === value);
  bytes.fill(0);
  if (!correct) { key.fill(0); fail("recovery-key-text", "The recovery key has a typing mistake. Compare each group with your written copy and correct it."); }
  return key;
}

interface KeyEnvelopeParts { header: Uint8Array; iterations: number; salt: Uint8Array; passwordNonce: Uint8Array; passwordWrapped: Uint8Array; recoveryPart: Uint8Array; recoveryNonce: Uint8Array; recoveryWrapped: Uint8Array; }

function readKeyEnvelope(envelope: Uint8Array): KeyEnvelopeParts {
  if (envelope.length !== KEY_ENVELOPE_LENGTH || !startsWith(envelope, KEY_ENVELOPE_MAGIC)) fail("key-file-format", `This is not a key file: it has ${envelope.length} bytes and must have ${KEY_ENVELOPE_LENGTH} bytes that start with KTKE. Select the key file of this application or restore it from a copy.`);
  if (envelope[4] !== FORMAT_VERSION) fail("unsupported-format", `The key file has format version ${envelope[4]}. This version of the application reads version ${FORMAT_VERSION}. Update the application.`);
  if (envelope[5] !== KDF_PBKDF2_SHA256) fail("unsupported-format", `The key file uses password method ${envelope[5]}. This version of the application knows method ${KDF_PBKDF2_SHA256} (PBKDF2-HMAC-SHA-256). Update the application.`);
  const iterations = new DataView(envelope.buffer, envelope.byteOffset, envelope.length).getUint32(6);
  if (iterations < MINIMUM_ITERATIONS || iterations > MAXIMUM_ITERATIONS) fail("key-file-format", `The key file has the iteration count ${iterations}. The accepted range is ${MINIMUM_ITERATIONS} to ${MAXIMUM_ITERATIONS}. The key file is damaged; restore it from a copy.`);
  const passwordStart = ENVELOPE_HEADER_LENGTH;
  const recoveryStart = passwordStart + NONCE_LENGTH + WRAPPED_LENGTH;
  return {
    header: envelope.subarray(0, ENVELOPE_HEADER_LENGTH), iterations, salt: envelope.subarray(10, ENVELOPE_HEADER_LENGTH),
    passwordNonce: envelope.subarray(passwordStart, passwordStart + NONCE_LENGTH), passwordWrapped: envelope.subarray(passwordStart + NONCE_LENGTH, recoveryStart),
    recoveryPart: envelope.subarray(recoveryStart), recoveryNonce: envelope.subarray(recoveryStart, recoveryStart + NONCE_LENGTH), recoveryWrapped: envelope.subarray(recoveryStart + NONCE_LENGTH),
  };
}

async function unwrapWithPassword(envelope: Uint8Array, password: string): Promise<Bytes> {
  const parts = readKeyEnvelope(envelope);
  const raw = await unseal(await derivePasswordKey(password, parts.salt, parts.iterations), parts.passwordNonce, parts.header, parts.passwordWrapped);
  return raw ?? fail("wrong-password", "The password is wrong, or the key file is damaged. Type the password again. If it is correct, restore the key file from a copy or use the recovery key.");
}

async function unwrapWithRecoveryKey(envelope: Uint8Array, recoveryKey: string): Promise<Bytes> {
  const parts = readKeyEnvelope(envelope);
  const recovery = await parseRecoveryKey(recoveryKey);
  const raw = await unseal(await importAesKey(recovery), parts.recoveryNonce, parts.header.subarray(0, MAGIC_LENGTH), parts.recoveryWrapped);
  recovery.fill(0);
  return raw ?? fail("wrong-recovery-key", "This recovery key does not open the key file, or the key file is damaged. Use the recovery key that was shown when encryption was turned on, or restore the key file from a copy.");
}

/** Makes the password part of a key file: header with a new salt, nonce and the data key wrapped by the password key. */
async function wrapWithPassword(raw: Uint8Array, password: string, iterations: number): Promise<Bytes> {
  checkIterations(iterations);
  const header = new Uint8Array(ENVELOPE_HEADER_LENGTH);
  header.set(KEY_ENVELOPE_MAGIC);
  header[4] = FORMAT_VERSION;
  header[5] = KDF_PBKDF2_SHA256;
  new DataView(header.buffer).setUint32(6, iterations);
  header.set(randomBytes(SALT_LENGTH), 10);
  const nonce = randomBytes(NONCE_LENGTH);
  return join(header, nonce, await seal(await derivePasswordKey(password, header.subarray(10), iterations), nonce, header, raw));
}

export interface KeyEnvelopeOptions {
  /** PBKDF2 iteration count. Default 600 000. Accepted: 100 000 to 10 000 000. */
  iterations?: number;
}

export interface NewKeyEnvelope {
  /** The key file. Save these 146 bytes; they are safe to store beside the encrypted data. */
  envelope: Uint8Array;
  /** Show this text to the person one time. The application must not save it. */
  recoveryKey: string;
  dataKey: DataKey;
}

/** Turns encryption on: makes a random data key and a random recovery key, and a key file that the password or the recovery key opens. */
export async function createKeyEnvelope(password: string, options: KeyEnvelopeOptions = {}): Promise<NewKeyEnvelope> {
  const raw = randomBytes(KEY_LENGTH);
  const recovery = randomBytes(KEY_LENGTH);
  try {
    const passwordPart = await wrapWithPassword(raw, password, options.iterations ?? DEFAULT_ITERATIONS);
    const recoveryNonce = randomBytes(NONCE_LENGTH);
    const recoveryWrapped = await seal(await importAesKey(recovery), recoveryNonce, passwordPart.subarray(0, MAGIC_LENGTH), raw);
    return { envelope: join(passwordPart, recoveryNonce, recoveryWrapped), recoveryKey: await formatRecoveryKey(recovery), dataKey: await importAesKey(raw) };
  } finally {
    raw.fill(0);
    recovery.fill(0);
  }
}

/** Gives the data key. Throws EncryptionError "wrong-password" when the password is wrong or the key file is changed. */
export async function openWithPassword(envelope: Uint8Array, password: string): Promise<DataKey> {
  const raw = await unwrapWithPassword(envelope, password);
  try { return await importAesKey(raw); } finally { raw.fill(0); }
}

/**
 * For "remember on this device": gives the data key and also its 32 bytes, which `importDataKey` opens again without the password.
 * Put the bytes only in the protected storage of the operating system and set them to zero at once after that. Every other unlock uses `openWithPassword`.
 */
export async function openWithPasswordForDevice(envelope: Uint8Array, password: string): Promise<{ dataKey: DataKey; raw: Uint8Array }> {
  const raw = await unwrapWithPassword(envelope, password);
  return { dataKey: await importAesKey(raw), raw };
}

/** Gives the data key. Throws "recovery-key-text" for a typing mistake and "wrong-recovery-key" when the key does not open this key file. */
export async function openWithRecoveryKey(envelope: Uint8Array, recoveryKey: string): Promise<DataKey> {
  const raw = await unwrapWithRecoveryKey(envelope, recoveryKey);
  try { return await importAesKey(raw); } finally { raw.fill(0); }
}

/** Gives a new key file for the new password. The data key and the recovery key stay the same, so encrypted data is not written again. Save the new key file in place of the old one. */
export async function changePassword(envelope: Uint8Array, currentPassword: string, newPassword: string, options: KeyEnvelopeOptions = {}): Promise<Uint8Array> {
  const raw = await unwrapWithPassword(envelope, currentPassword);
  try { return join(await wrapWithPassword(raw, newPassword, options.iterations ?? DEFAULT_ITERATIONS), readKeyEnvelope(envelope).recoveryPart); } finally { raw.fill(0); }
}

/** For a forgotten password: gives a new key file for the new password. The recovery key stays valid. */
export async function resetPassword(envelope: Uint8Array, recoveryKey: string, newPassword: string, options: KeyEnvelopeOptions = {}): Promise<Uint8Array> {
  const raw = await unwrapWithRecoveryKey(envelope, recoveryKey);
  try { return join(await wrapWithPassword(raw, newPassword, options.iterations ?? DEFAULT_ITERATIONS), readKeyEnvelope(envelope).recoveryPart); } finally { raw.fill(0); }
}

function formatHeader(magic: Uint8Array): Bytes {
  return join(magic, Uint8Array.of(FORMAT_VERSION));
}

function checkFormat(bytes: Uint8Array, magic: Uint8Array, minimumLength: number, name: string) {
  if (bytes.length < minimumLength || !startsWith(bytes, magic)) fail("data-format", `This is not ${name}: it has ${bytes.length} bytes and must have ${minimumLength} or more bytes that start with ${new TextDecoder().decode(magic)}. The data is not encrypted by this application, or its start is missing.`);
  if (bytes[4] !== FORMAT_VERSION) fail("unsupported-format", `The encrypted data has format version ${bytes[4]}. This version of the application reads version ${FORMAT_VERSION}. Update the application.`);
}

const DAMAGED = "Cannot decrypt the data. It is damaged, incomplete or moved from another place, or it belongs to another key. Restore it from a copy.";

/** Encrypts one small item. `context` is the place of the item, for example a record identifier or a file name. Decryption needs the same context, so the item cannot be moved to another place. */
export async function encryptBytes(dataKey: DataKey, bytes: Uint8Array, context: string): Promise<Uint8Array> {
  const header = formatHeader(RECORD_MAGIC);
  const nonce = randomBytes(NONCE_LENGTH);
  return join(header, nonce, await seal(dataKey, nonce, join(header, encoder.encode(context)), bytes));
}

export async function decryptBytes(dataKey: DataKey, encrypted: Uint8Array, context: string): Promise<Uint8Array> {
  checkFormat(encrypted, RECORD_MAGIC, RECORD_HEADER_LENGTH + TAG_LENGTH, "an encrypted record");
  const bytes = await unseal(dataKey, encrypted.subarray(MAGIC_LENGTH, RECORD_HEADER_LENGTH), join(encrypted.subarray(0, MAGIC_LENGTH), encoder.encode(context)), encrypted.subarray(RECORD_HEADER_LENGTH));
  return bytes ?? fail("data-damaged", DAMAGED);
}

export interface ChunkOptions {
  /** Bytes of data in one chunk. Default 65 536. Accepted: 16 to 4 194 304. */
  chunkSize?: number;
}

/** Each chunked item has its own random key, so the chunk number alone is a safe nonce. */
function chunkCipher(itemKey: CryptoKey) {
  const authenticated = new Uint8Array(1);
  const nonce = new Uint8Array(NONCE_LENGTH);
  let counter = 0;
  function next(last: boolean) {
    if (counter > 0xffffffff) fail("parameter", "The data has more than 4 294 967 296 chunks. Use a larger chunk size.");
    authenticated[0] = last ? 1 : 0;
    new DataView(nonce.buffer).setUint32(NONCE_LENGTH - 4, counter);
    counter += 1;
  }
  return {
    seal(data: Uint8Array, last: boolean) { next(last); return seal(itemKey, nonce, authenticated, data); },
    async unseal(data: Uint8Array, last: boolean) { next(last); return await unseal(itemKey, nonce, authenticated, data) ?? fail("data-damaged", DAMAGED); },
  };
}

async function createEncryptor(dataKey: DataKey, context: string, options: ChunkOptions) {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  if (!Number.isInteger(chunkSize) || chunkSize < MINIMUM_CHUNK_SIZE || chunkSize > MAXIMUM_CHUNK_SIZE) fail("parameter", `The chunk size ${chunkSize} is not accepted. Use a whole number from ${MINIMUM_CHUNK_SIZE} to ${MAXIMUM_CHUNK_SIZE}, for example ${DEFAULT_CHUNK_SIZE}.`);
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, chunkSize);
  const fixed = join(formatHeader(STREAM_MAGIC), size);
  const keyNonce = randomBytes(NONCE_LENGTH);
  const rawItemKey = randomBytes(KEY_LENGTH);
  const header = join(fixed, keyNonce, await seal(dataKey, keyNonce, join(fixed, encoder.encode(context)), rawItemKey));
  const cipher = chunkCipher(await importAesKey(rawItemKey));
  rawItemKey.fill(0);
  let pending: Uint8Array = new Uint8Array(0);
  return {
    header,
    /** A chunk leaves only when more data follows it, so the last chunk is known at the end. */
    async update(bytes: Uint8Array): Promise<Uint8Array[]> {
      const data = pending.length ? join(pending, bytes) : bytes;
      const chunks: Uint8Array[] = [];
      let offset = 0;
      for (; data.length - offset > chunkSize; offset += chunkSize) chunks.push(await cipher.seal(data.subarray(offset, offset + chunkSize), false));
      pending = data.slice(offset);
      return chunks;
    },
    finish(): Promise<Uint8Array> { return cipher.seal(pending, true); },
  };
}

function createDecryptor(dataKey: DataKey, context: string) {
  let pending: Uint8Array = new Uint8Array(0);
  let cipher: ReturnType<typeof chunkCipher> | undefined;
  let sealedSize = 0;
  return {
    async update(bytes: Uint8Array): Promise<Uint8Array[]> {
      const data = pending.length ? join(pending, bytes) : bytes;
      const chunks: Uint8Array[] = [];
      let offset = 0;
      if (!cipher && data.length >= STREAM_HEADER_LENGTH) {
        checkFormat(data, STREAM_MAGIC, STREAM_HEADER_LENGTH, "encrypted chunked data");
        const chunkSize = new DataView(data.buffer, data.byteOffset, data.length).getUint32(MAGIC_LENGTH);
        if (chunkSize < MINIMUM_CHUNK_SIZE || chunkSize > MAXIMUM_CHUNK_SIZE) fail("data-format", `The encrypted data has the chunk size ${chunkSize}. The accepted range is ${MINIMUM_CHUNK_SIZE} to ${MAXIMUM_CHUNK_SIZE}. The data is damaged; restore it from a copy.`);
        const rawItemKey = await unseal(dataKey, data.subarray(STREAM_FIXED_LENGTH, STREAM_FIXED_LENGTH + NONCE_LENGTH), join(data.subarray(0, STREAM_FIXED_LENGTH), encoder.encode(context)), data.subarray(STREAM_FIXED_LENGTH + NONCE_LENGTH, STREAM_HEADER_LENGTH)) ?? fail("data-damaged", DAMAGED);
        cipher = chunkCipher(await importAesKey(rawItemKey));
        rawItemKey.fill(0);
        sealedSize = chunkSize + TAG_LENGTH;
        offset = STREAM_HEADER_LENGTH;
      }
      if (cipher) for (; data.length - offset > sealedSize; offset += sealedSize) chunks.push(await cipher.unseal(data.subarray(offset, offset + sealedSize), false));
      pending = data.slice(offset);
      return chunks;
    },
    async finish(): Promise<Uint8Array> {
      if (!cipher) { checkFormat(pending, STREAM_MAGIC, STREAM_HEADER_LENGTH, "encrypted chunked data"); return fail("data-damaged", DAMAGED); }
      if (pending.length < TAG_LENGTH) fail("data-damaged", DAMAGED);
      return cipher.unseal(pending, true);
    },
  };
}

/** Encrypts data of any size in one call, in the chunked format. Use it when the data is in memory and can be larger than a few megabytes. */
export async function encryptChunkedBytes(dataKey: DataKey, bytes: Uint8Array, context: string, options: ChunkOptions = {}): Promise<Uint8Array> {
  const encryptor = await createEncryptor(dataKey, context, options);
  return join(encryptor.header, ...await encryptor.update(bytes), await encryptor.finish());
}

export async function decryptChunkedBytes(dataKey: DataKey, encrypted: Uint8Array, context: string): Promise<Uint8Array> {
  const decryptor = createDecryptor(dataKey, context);
  return join(...await decryptor.update(encrypted), await decryptor.finish());
}

/** A stream step that encrypts, for example `file.stream().pipeThrough(createEncryptionStream(dataKey, file.name))`. The output has the same chunked format as encryptChunkedBytes. A chunk size outside the limits makes the stream fail with EncryptionError "parameter". */
export function createEncryptionStream(dataKey: DataKey, context: string, options: ChunkOptions = {}): TransformStream<Uint8Array, Uint8Array> {
  let encryptor: Awaited<ReturnType<typeof createEncryptor>>;
  return new TransformStream<Uint8Array, Uint8Array>({
    async start(controller) { encryptor = await createEncryptor(dataKey, context, options); controller.enqueue(encryptor.header); },
    async transform(bytes, controller) { for (const chunk of await encryptor.update(bytes)) controller.enqueue(chunk); },
    async flush(controller) { controller.enqueue(await encryptor.finish()); },
  });
}

/** A stream step that decrypts. Each chunk that leaves it is authentic, but only a stream that ends without an error is complete: a cut stream gives an error at its end. Do not keep a partial result. */
export function createDecryptionStream(dataKey: DataKey, context: string): TransformStream<Uint8Array, Uint8Array> {
  const decryptor = createDecryptor(dataKey, context);
  return new TransformStream<Uint8Array, Uint8Array>({
    async transform(bytes, controller) { for (const chunk of await decryptor.update(bytes)) controller.enqueue(chunk); },
    async flush(controller) { controller.enqueue(await decryptor.finish()); },
  });
}

export type EncryptedKind = "key-envelope" | "record" | "chunked";

/** Tells what the first bytes of a file say it is, or null for data that this module did not write. An application uses it to continue an interrupted "encrypt all" or "decrypt all" pass. Four bytes are enough. */
export function readEncryptedKind(bytes: Uint8Array): EncryptedKind | null {
  if (startsWith(bytes, KEY_ENVELOPE_MAGIC)) return "key-envelope";
  if (startsWith(bytes, RECORD_MAGIC)) return "record";
  if (startsWith(bytes, STREAM_MAGIC)) return "chunked";
  return null;
}
