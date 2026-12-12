import { describe, expect, test } from "bun:test";
import { DEFAULT_DATE_FORMAT, compileDateFormat, formatDateTime, isDateFormat, renderDate } from "../../src/date-format/index";

const sample = new Date(2026, 6, 16, 11, 52, 2);

describe("date format", () => {
  test("default format hides only the current year", () => {
    const current = new Date(new Date().getFullYear(), 6, 16, 11, 52, 2);
    expect(formatDateTime(current)).toBe("Jul 16 11:52:02");
    expect(formatDateTime(new Date(2020, 6, 16, 11, 52, 2), undefined, "ru")).toBe("2020 июл 16 11:52:02");
    expect(formatDateTime(current, "YYYY-MM-DD HH:ii:ss", "en", false)).toBe(`${current.getFullYear()}-07-16 11:52:02`);
  });
  test("custom variables and AM/PM", () => {
    expect(formatDateTime(sample, "DD MMM YYYY HH:ii", "ru", false)).toBe("16 июл 2026 11:52");
    expect(formatDateTime(sample, "MM/DD/YYYY hh:ii:ss A", "en", false)).toBe("07/16/2026 11:52:02 AM");
  });
  test("invalid formats are rejected and fall back to the default", () => {
    expect(isDateFormat("YYYY-MM")).toBe(false);
    expect(isDateFormat("YYYY-MM-DD hh:ii")).toBe(false);
    expect(formatDateTime(sample, "bad", "en", false)).toBe("2026 Jul 16 11:52:02");
    expect(formatDateTime("not a date")).toBe("");
  });
  test("shortening hides date parts that match today", () => {
    const pieces = compileDateFormat(DEFAULT_DATE_FORMAT)!;
    expect(renderDate(sample, new Date(2026, 6, 16), pieces, true, "en")?.visible).toBe("11:52:02");
    expect(renderDate(sample, new Date(2026, 6, 1), pieces, true, "en")?.visible).toBe("16 11:52:02");
    expect(renderDate(sample, new Date(2026, 6, 16), pieces, "year", "en")?.visible).toBe("Jul 16 11:52:02");
    expect(renderDate(sample, new Date(2025, 0, 1), pieces, true, "en")?.visible).toBe("2026 Jul 16 11:52:02");
  });
});
