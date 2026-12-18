import { describe, expect, test } from "bun:test";
import { formatBytes, formatDuration, releaseAssetName } from "../../src/format/index";

describe("formatBytes", () => {
  test("uses 1024-based units and integer bytes", () => {
    expect(formatBytes(0, { locale: "en" })).toBe("0 B");
    expect(formatBytes(1023, { locale: "en" })).toBe("1,023 B");
    expect(formatBytes(1536, { locale: "en" })).toBe("1.5 KB");
    expect(formatBytes(5 * 1024 ** 3, { locale: "en" })).toBe("5 GB");
    expect(formatBytes(3 * 1024 ** 5, { locale: "en" })).toBe("3,072 TB");
  });
  test("accepts translated units and a fraction rule", () => {
    expect(formatBytes(1234567, { locale: "ru", units: ["Б", "КБ", "МБ", "ГБ", "ТБ"] })).toBe("1,18 МБ");
    const rule = (value: number) => value < 10 ? 2 : 1;
    expect(formatBytes(12.345 * 1024, { locale: "en", maximumFractionDigits: rule })).toBe("12.3 KB");
    expect(formatBytes(1.2345 * 1024, { locale: "en", maximumFractionDigits: rule })).toBe("1.23 KB");
  });
  test("invalid input formats as zero", () => {
    expect(formatBytes(Number.NaN, { locale: "en" })).toBe("0 B");
    expect(formatBytes(-5, { locale: "en" })).toBe("0 B");
  });
});

describe("formatDuration", () => {
  test("minutes, seconds and hours", () => {
    expect(formatDuration(65)).toBe("01:05");
    expect(formatDuration(65, { minuteDigits: 1 })).toBe("1:05");
    expect(formatDuration(3725)).toBe("1:02:05");
    expect(formatDuration(3725, { minuteDigits: 1 })).toBe("1:02:05");
    expect(formatDuration(59.9)).toBe("00:59");
  });
  test("tenths of a second", () => {
    expect(formatDuration(65.34, { fractionDigits: 1 })).toBe("01:05.3");
    expect(formatDuration(59.96, { fractionDigits: 1 })).toBe("01:00.0");
  });
  test("invalid input formats as zero", () => {
    expect(formatDuration(Number.NaN)).toBe("00:00");
    expect(formatDuration(-3)).toBe("00:00");
  });
});

test("releaseAssetName puts a safe tag into every {tag} place", () => {
  expect(releaseAssetName("app-{tag}-linux-{tag}.zip", "v1.2.0")).toBe("app-v1.2.0-linux-v1.2.0.zip");
  expect(releaseAssetName("{tag}", "release/v1 beta+2")).toBe("release-v1-beta-2");
  expect(releaseAssetName("app.zip", "v1")).toBe("app.zip");
});
