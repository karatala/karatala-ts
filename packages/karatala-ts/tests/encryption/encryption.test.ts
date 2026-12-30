import { describe, expect, test } from "bun:test";
import { createCipheriv, pbkdf2Sync } from "node:crypto";
import { changePassword, createDecryptionStream, createEncryptionStream, createKeyEnvelope, decryptBytes, decryptChunkedBytes, encryptBytes, encryptChunkedBytes, EncryptionError, formatRecoveryKey, importDataKey, KEY_ENVELOPE_LENGTH, openWithPassword, openWithPasswordForDevice, openWithRecoveryKey, parseRecoveryKey, readEncryptedKind, resetPassword } from "../../src/encryption/index";
import vectors from "./vectors.json";

const fast = { iterations: 100_000 };
const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");
const bytesOf = (text: string) => new Uint8Array(Buffer.from(text, "hex"));
const sample = (length: number) => Uint8Array.from({ length }, (_, idx) => (idx * 7 + 3) & 255);

async function codeOf(action: Promise<unknown>) {
  try { await action; } catch (error) { if (error instanceof EncryptionError) return error.code; throw error; }
  return "no error";
}

function changed(bytes: Uint8Array, offset: number) {
  const copy = bytes.slice();
  copy[offset] ^= 1;
  return copy;
}

async function throughStream(bytes: Uint8Array, step: TransformStream<Uint8Array, Uint8Array>, pieceSize: number) {
  const source = new ReadableStream<Uint8Array>({ start(controller) { for (let offset = 0; offset < bytes.length; offset += pieceSize) controller.enqueue(bytes.slice(offset, offset + pieceSize)); controller.close(); } });
  return new Uint8Array(await new Response(source.pipeThrough(step)).arrayBuffer());
}

function nodeGcm(key: Uint8Array, nonce: Uint8Array, authenticated: Uint8Array, data: Uint8Array) {
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(authenticated);
  return Buffer.concat([cipher.update(data), cipher.final(), cipher.getAuthTag()]);
}

const uint32 = (value: number) => { const out = Buffer.alloc(4); out.writeUInt32BE(value); return out; };
const session = createKeyEnvelope("correct horse", fast);

describe("known answers", () => {
  test("the runtime gives the published PBKDF2 and AES-GCM answers", async () => {
    const pbkdf2 = vectors.published.pbkdf2;
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(pbkdf2.password), "PBKDF2", false, ["deriveBits"]);
    expect(hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(pbkdf2.salt), iterations: pbkdf2.iterations }, material, 512)))).toBe("55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783");
    const aesGcm = vectors.published.aesGcm;
    const key = await crypto.subtle.importKey("raw", bytesOf(aesGcm.keyHex), "AES-GCM", false, ["encrypt"]);
    expect(hex(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: bytesOf(aesGcm.nonceHex) }, key, bytesOf(aesGcm.plaintextHex))))).toBe("cea7403d4d606b6e074ec5d3baf39d18d0d1c8a799996bf0265b98b5d48ab919");
  });

  test("the fixture has the documented layout when a second implementation builds it", () => {
    const passwordKey = pbkdf2Sync(Buffer.from(vectors.passwordKey.normalizedPasswordUtf8Hex, "hex"), bytesOf(vectors.passwordKey.saltHex), vectors.passwordKey.iterations, 32, "sha256");
    expect(hex(passwordKey)).toBe(vectors.passwordKey.keyHex);
    expect(Buffer.from(vectors.passwordKey.password.normalize("NFKC")).toString("hex")).toBe(vectors.passwordKey.normalizedPasswordUtf8Hex);
    const envelope = vectors.keyEnvelope;
    const dataKey = bytesOf(envelope.dataKeyHex);
    const header = Buffer.concat([Buffer.from("KTKE"), Buffer.from([1, 1]), uint32(envelope.iterations), bytesOf(envelope.saltHex)]);
    expect(hex(header)).toBe(envelope.passwordAuthenticatedHex);
    expect(hex(Buffer.concat([header, bytesOf(envelope.passwordNonceHex), nodeGcm(passwordKey, bytesOf(envelope.passwordNonceHex), header, dataKey), bytesOf(envelope.recoveryNonceHex), nodeGcm(bytesOf(envelope.recoveryKeyHex), bytesOf(envelope.recoveryNonceHex), header.subarray(0, 5), dataKey)]))).toBe(envelope.envelopeHex);
    const record = vectors.record;
    const recordHeader = Buffer.concat([Buffer.from("KTKR"), Buffer.from([1])]);
    expect(hex(Buffer.concat([recordHeader, bytesOf(record.nonceHex), nodeGcm(dataKey, bytesOf(record.nonceHex), Buffer.concat([recordHeader, Buffer.from(record.context)]), bytesOf(record.plaintextHex))]))).toBe(record.recordHex);
    const chunked = vectors.chunked;
    const plain = bytesOf(chunked.plaintextHex);
    const chunkedFixed = Buffer.concat([Buffer.from("KTKS"), Buffer.from([1]), uint32(chunked.chunkSize)]);
    const chunkedHeader = Buffer.concat([chunkedFixed, bytesOf(chunked.keyNonceHex), nodeGcm(dataKey, bytesOf(chunked.keyNonceHex), Buffer.concat([chunkedFixed, Buffer.from(chunked.context)]), bytesOf(chunked.itemKeyHex))]);
    const parts = [chunkedHeader];
    for (let idx = 0; idx * chunked.chunkSize < plain.length; idx += 1) {
      const last = (idx + 1) * chunked.chunkSize >= plain.length;
      parts.push(nodeGcm(bytesOf(chunked.itemKeyHex), Buffer.concat([Buffer.alloc(8), uint32(idx)]), Buffer.from([last ? 1 : 0]), plain.subarray(idx * chunked.chunkSize, (idx + 1) * chunked.chunkSize)));
    }
    expect(hex(Buffer.concat(parts))).toBe(chunked.chunkedHex);
  });

  test("the module opens the fixture with the password and with the recovery key", async () => {
    const envelope = bytesOf(vectors.keyEnvelope.envelopeHex);
    for (const dataKey of [await openWithPassword(envelope, vectors.keyEnvelope.password), await openWithRecoveryKey(envelope, vectors.recoveryKey.text)]) {
      expect(hex(await decryptBytes(dataKey, bytesOf(vectors.record.recordHex), vectors.record.context))).toBe(vectors.record.plaintextHex);
      expect(hex(await decryptChunkedBytes(dataKey, bytesOf(vectors.chunked.chunkedHex), vectors.chunked.context))).toBe(vectors.chunked.plaintextHex);
      expect(hex(await throughStream(bytesOf(vectors.chunked.chunkedHex), createDecryptionStream(dataKey, vectors.chunked.context), 5))).toBe(vectors.chunked.plaintextHex);
    }
  });

  test("the recovery key text of the fixture is written and read", async () => {
    expect(await formatRecoveryKey(bytesOf(vectors.recoveryKey.keyHex))).toBe(vectors.recoveryKey.text);
    expect(hex(await parseRecoveryKey(vectors.recoveryKey.text))).toBe(vectors.recoveryKey.keyHex);
    expect(hex(await parseRecoveryKey(` ${vectors.recoveryKey.text.toLowerCase().replaceAll("-", " ").replaceAll("0", "o").replaceAll("1", "l")} `))).toBe(vectors.recoveryKey.keyHex);
  });
});

describe("key envelope", () => {
  test("the password and the recovery key give the same data key, which cannot be exported", async () => {
    const { envelope, recoveryKey, dataKey } = await session;
    expect(envelope.length).toBe(KEY_ENVELOPE_LENGTH);
    expect(recoveryKey).toMatch(/^([0-9A-HJKMNP-TV-Z]{5}-){10}[0-9A-HJKMNP-TV-Z]{5}$/);
    expect(dataKey.extractable).toBe(false);
    const encrypted = await encryptBytes(dataKey, sample(100), "note");
    for (const key of [await openWithPassword(envelope, "correct horse"), await openWithRecoveryKey(envelope, recoveryKey)]) {
      expect(key.extractable).toBe(false);
      expect(await decryptBytes(key, encrypted, "note")).toEqual(sample(100));
    }
  });

  test("the key for the protected storage of a device opens the same data later without the password", async () => {
    const { envelope, dataKey } = await session, encrypted = await encryptBytes(dataKey, sample(100), "note");
    const device = await openWithPasswordForDevice(envelope, "correct horse");
    expect(device.raw.length).toBe(32);
    for (const key of [device.dataKey, await importDataKey(device.raw)]) {
      expect(key.extractable).toBe(false);
      expect(await decryptBytes(key, encrypted, "note")).toEqual(sample(100));
    }
    expect(await codeOf(openWithPasswordForDevice(envelope, "correct horsf"))).toBe("wrong-password");
    expect(await codeOf(importDataKey(device.raw.slice(1)))).toBe("parameter");
  });

  test("two envelopes for one password differ and do not open each other's data", async () => {
    const { envelope, dataKey } = await session;
    const other = await createKeyEnvelope("correct horse", fast);
    expect(hex(other.envelope)).not.toBe(hex(envelope));
    expect(other.recoveryKey).not.toBe((await session).recoveryKey);
    expect(await codeOf(decryptBytes(other.dataKey, await encryptBytes(dataKey, sample(8), "note"), "note"))).toBe("data-damaged");
  });

  test("the password is normalized with NFKC", async () => {
    const { envelope } = await createKeyEnvelope("oﬃce ①", fast);
    expect((await openWithPassword(envelope, "office 1")).type).toBe("secret");
  });

  test("an empty password is refused", async () => {
    expect(await codeOf(createKeyEnvelope("", fast))).toBe("empty-password");
    expect(await codeOf(openWithPassword((await session).envelope, ""))).toBe("empty-password");
    expect(await codeOf(changePassword((await session).envelope, "correct horse", "", fast))).toBe("empty-password");
  });

  test("a wrong password and a wrong recovery key are reported", async () => {
    const { envelope } = await session;
    expect(await codeOf(openWithPassword(envelope, "correct horsf"))).toBe("wrong-password");
    expect(await codeOf(openWithRecoveryKey(envelope, (await createKeyEnvelope("other", fast)).recoveryKey))).toBe("wrong-recovery-key");
  });

  test("a typing mistake in the recovery key stops before decryption", async () => {
    const text = vectors.recoveryKey.text;
    expect(await codeOf(parseRecoveryKey(text.replace("G20R5", "G20R6")))).toBe("recovery-key-text");
    expect(await codeOf(parseRecoveryKey(text.replace("G20R5-0W4GP", "0W4GP-G20R5")))).toBe("recovery-key-text");
    expect(await codeOf(parseRecoveryKey(text.slice(0, -1)))).toBe("recovery-key-text");
    expect(await codeOf(parseRecoveryKey(text.replace("G", "U")))).toBe("recovery-key-text");
    expect(await codeOf(openWithRecoveryKey(new Uint8Array(3), text.replace("G20R5", "G20R6")))).toBe("key-file-format");
    expect(await codeOf(openWithRecoveryKey(bytesOf(vectors.keyEnvelope.envelopeHex), text.replace("G20R5", "G20R6")))).toBe("recovery-key-text");
  });

  test("a changed password opens old data and the old password stops", async () => {
    const { envelope, recoveryKey, dataKey } = await session;
    const encrypted = await encryptBytes(dataKey, sample(50), "note");
    const next = await changePassword(envelope, "correct horse", "new battery", fast);
    expect(await decryptBytes(await openWithPassword(next, "new battery"), encrypted, "note")).toEqual(sample(50));
    expect(await decryptBytes(await openWithRecoveryKey(next, recoveryKey), encrypted, "note")).toEqual(sample(50));
    expect(await codeOf(openWithPassword(next, "correct horse"))).toBe("wrong-password");
    expect(await codeOf(changePassword(envelope, "not the password", "new battery", fast))).toBe("wrong-password");
  });

  test("the recovery key sets a new password", async () => {
    const { envelope, recoveryKey, dataKey } = await session;
    const encrypted = await encryptBytes(dataKey, sample(50), "note");
    const next = await resetPassword(envelope, recoveryKey, "after reset", fast);
    expect(await decryptBytes(await openWithPassword(next, "after reset"), encrypted, "note")).toEqual(sample(50));
    expect(await decryptBytes(await openWithRecoveryKey(next, recoveryKey), encrypted, "note")).toEqual(sample(50));
    expect(await codeOf(openWithPassword(next, "correct horse"))).toBe("wrong-password");
  });

  test("a change in each field of the key file is found", async () => {
    const { envelope, recoveryKey } = await session;
    expect(await codeOf(openWithPassword(changed(envelope, 0), "correct horse"))).toBe("key-file-format");
    expect(await codeOf(openWithPassword(changed(envelope, 4), "correct horse"))).toBe("unsupported-format");
    expect(await codeOf(openWithPassword(changed(envelope, 5), "correct horse"))).toBe("unsupported-format");
    expect(await codeOf(openWithPassword(changed(envelope, 9), "correct horse"))).toBe("wrong-password");
    expect(await codeOf(openWithPassword(changed(envelope, 10), "correct horse"))).toBe("wrong-password");
    expect(await codeOf(openWithPassword(changed(envelope, 25), "correct horse"))).toBe("wrong-password");
    expect(await codeOf(openWithPassword(changed(envelope, 26), "correct horse"))).toBe("wrong-password");
    expect(await codeOf(openWithPassword(changed(envelope, 38), "correct horse"))).toBe("wrong-password");
    expect(await codeOf(openWithPassword(changed(envelope, 85), "correct horse"))).toBe("wrong-password");
    expect(await codeOf(openWithRecoveryKey(changed(envelope, 86), recoveryKey))).toBe("wrong-recovery-key");
    expect(await codeOf(openWithRecoveryKey(changed(envelope, 98), recoveryKey))).toBe("wrong-recovery-key");
    expect(await codeOf(openWithRecoveryKey(changed(envelope, 145), recoveryKey))).toBe("wrong-recovery-key");
    expect((await openWithPassword(changed(envelope, 145), "correct horse")).type).toBe("secret");
    expect(await codeOf(openWithPassword(envelope.slice(0, 145), "correct horse"))).toBe("key-file-format");
    expect(await codeOf(openWithPassword(new Uint8Array([...envelope, 0]), "correct horse"))).toBe("key-file-format");
  });

  test("an iteration count outside the limits is refused", async () => {
    const { envelope } = await session;
    for (const iterations of [1, 99_999, 10_000_001, 0xffffffff]) {
      const copy = envelope.slice();
      new DataView(copy.buffer).setUint32(6, iterations);
      expect(await codeOf(openWithPassword(copy, "correct horse"))).toBe("key-file-format");
      expect(await codeOf(openWithRecoveryKey(copy, (await session).recoveryKey))).toBe("key-file-format");
    }
    for (const iterations of [1000, 99_999, 10_000_001, 100_000.5]) expect(await codeOf(createKeyEnvelope("correct horse", { iterations }))).toBe("parameter");
    expect(new DataView((await session).envelope.buffer).getUint32(6)).toBe(100_000);
  });
});

describe("records", () => {
  test("data of several sizes comes back, and each encryption differs", async () => {
    const { dataKey } = await session;
    for (const length of [0, 1, 16, 1000]) {
      const encrypted = await encryptBytes(dataKey, sample(length), "settings.json");
      expect(encrypted.length).toBe(length + 33);
      expect(readEncryptedKind(encrypted)).toBe("record");
      expect(await decryptBytes(dataKey, encrypted, "settings.json")).toEqual(sample(length));
    }
    expect(hex(await encryptBytes(dataKey, sample(16), "same"))).not.toBe(hex(await encryptBytes(dataKey, sample(16), "same")));
  });

  test("a wrong context, a changed bit and a cut record are found", async () => {
    const { dataKey } = await session;
    const encrypted = await encryptBytes(dataKey, sample(40), "record-1");
    expect(await codeOf(decryptBytes(dataKey, encrypted, "record-2"))).toBe("data-damaged");
    for (const offset of [5, 16, 17, 40, encrypted.length - 1]) expect(await codeOf(decryptBytes(dataKey, changed(encrypted, offset), "record-1"))).toBe("data-damaged");
    expect(await codeOf(decryptBytes(dataKey, encrypted.slice(0, -1), "record-1"))).toBe("data-damaged");
    expect(await codeOf(decryptBytes(dataKey, changed(encrypted, 0), "record-1"))).toBe("data-format");
    expect(await codeOf(decryptBytes(dataKey, changed(encrypted, 4), "record-1"))).toBe("unsupported-format");
    expect(await codeOf(decryptBytes(dataKey, encrypted.slice(0, 20), "record-1"))).toBe("data-format");
    expect(await codeOf(decryptBytes(dataKey, sample(64), "record-1"))).toBe("data-format");
  });
});

describe("chunked data", () => {
  const chunkSize = 16;
  const sealedSize = chunkSize + 16;

  test("empty data, one exact chunk and many chunks come back from both interfaces", async () => {
    const { dataKey } = await session;
    for (const length of [0, 1, 15, 16, 17, 32, 48, 1000]) {
      const encrypted = await encryptChunkedBytes(dataKey, sample(length), "track", { chunkSize });
      const chunkCount = Math.max(1, Math.ceil(length / chunkSize));
      expect(encrypted.length).toBe(69 + length + chunkCount * 16);
      expect(readEncryptedKind(encrypted)).toBe("chunked");
      expect(await decryptChunkedBytes(dataKey, encrypted, "track")).toEqual(sample(length));
      expect(await throughStream(encrypted, createDecryptionStream(dataKey, "track"), 7)).toEqual(sample(length));
      const streamed = await throughStream(sample(length), createEncryptionStream(dataKey, "track", { chunkSize }), 5);
      expect(streamed.length).toBe(encrypted.length);
      expect(await decryptChunkedBytes(dataKey, streamed, "track")).toEqual(sample(length));
    }
  });

  test("the default chunk size is 64 KiB", async () => {
    const { dataKey } = await session;
    const encrypted = await encryptChunkedBytes(dataKey, sample(150_000), "large");
    expect(new DataView(encrypted.buffer).getUint32(5)).toBe(65_536);
    expect(encrypted.length).toBe(69 + 150_000 + 3 * 16);
    expect(await throughStream(encrypted, createDecryptionStream(dataKey, "large"), 40_000)).toEqual(sample(150_000));
  });

  test("a cut, a removed chunk, swapped chunks, added bytes and a wrong context are found", async () => {
    const { dataKey } = await session;
    const encrypted = await encryptChunkedBytes(dataKey, sample(48), "track", { chunkSize });
    const chunk = (idx: number) => encrypted.slice(69 + idx * sealedSize, 69 + (idx + 1) * sealedSize);
    const header = encrypted.slice(0, 69);
    const cases: Record<string, Uint8Array> = {
      "last chunk removed": encrypted.slice(0, 69 + 2 * sealedSize),
      "cut inside the last chunk": encrypted.slice(0, -5),
      "only the header": header,
      "first chunk removed": new Uint8Array([...header, ...chunk(1), ...chunk(2)]),
      "middle chunk removed": new Uint8Array([...header, ...chunk(0), ...chunk(2)]),
      "chunks swapped": new Uint8Array([...header, ...chunk(1), ...chunk(0), ...chunk(2)]),
      "chunk repeated": new Uint8Array([...header, ...chunk(0), ...chunk(0), ...chunk(1), ...chunk(2)]),
      "bytes added": new Uint8Array([...encrypted, ...chunk(2)]),
      "bit changed in data": changed(encrypted, 72),
      "bit changed in the last tag": changed(encrypted, encrypted.length - 1),
      "bit changed in the key nonce": changed(encrypted, 12),
      "bit changed in the wrapped item key": changed(encrypted, 30),
      "bit changed in the chunk size": changed(encrypted, 8),
    };
    for (const [name, bytes] of Object.entries(cases)) {
      expect(`${name}: ${await codeOf(decryptChunkedBytes(dataKey, bytes, "track"))}`).toBe(`${name}: data-damaged`);
      expect(`${name}: ${await codeOf(throughStream(bytes, createDecryptionStream(dataKey, "track"), 9))}`).toBe(`${name}: data-damaged`);
    }
    expect(await codeOf(decryptChunkedBytes(dataKey, encrypted, "other track"))).toBe("data-damaged");
    expect(await codeOf(decryptChunkedBytes(dataKey, changed(encrypted, 0), "track"))).toBe("data-format");
    expect(await codeOf(decryptChunkedBytes(dataKey, changed(encrypted, 4), "track"))).toBe("unsupported-format");
    expect(await codeOf(decryptChunkedBytes(dataKey, encrypted.slice(0, 10), "track"))).toBe("data-format");
    expect(await codeOf(decryptChunkedBytes(dataKey, new Uint8Array(0), "track"))).toBe("data-format");
    const zeroSize = encrypted.slice();
    new DataView(zeroSize.buffer).setUint32(5, 0);
    expect(await codeOf(decryptChunkedBytes(dataKey, zeroSize, "track"))).toBe("data-format");
  });

  test("a record is not accepted as a chunk and a chunk size outside the limits is refused", async () => {
    const { dataKey } = await session;
    expect(await codeOf(decryptChunkedBytes(dataKey, await encryptBytes(dataKey, sample(40), "track"), "track"))).toBe("data-format");
    for (const size of [0, 15, 4_194_305, 16.5]) expect(await codeOf(encryptChunkedBytes(dataKey, sample(4), "track", { chunkSize: size }))).toBe("parameter");
    expect(await codeOf(throughStream(sample(4), createEncryptionStream(dataKey, "track", { chunkSize: 1 }), 4))).toBe("parameter");
  });
});

test("readEncryptedKind names the three formats and nothing else", async () => {
  expect(readEncryptedKind((await session).envelope)).toBe("key-envelope");
  expect(readEncryptedKind(new TextEncoder().encode("KTKR"))).toBe("record");
  expect(readEncryptedKind(new TextEncoder().encode("{\"tracks\":[]}"))).toBe(null);
  expect(readEncryptedKind(new Uint8Array(0))).toBe(null);
});
