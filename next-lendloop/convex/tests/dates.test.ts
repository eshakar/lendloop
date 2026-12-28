import { describe, expect, it } from "vitest";
import { addDays, isValidDate, today } from "../lib/dates";

describe("dates", () => {
  it("decides today in APP_TIMEZONE, not UTC", () => {
    // Tests run with APP_TIMEZONE=Asia/Kolkata, which is 5.5 hours ahead of UTC.
    expect(today(Date.UTC(2026, 0, 31, 18, 29))).toBe("2026-01-31");
    expect(today(Date.UTC(2026, 0, 31, 18, 30))).toBe("2026-02-01");
  });

  it("adds days across months and leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
  });

  it("accepts only real calendar dates", () => {
    expect(isValidDate("2026-02-28")).toBe(true);
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("2026-2-3")).toBe(false);
    expect(isValidDate("tomorrow")).toBe(false);
  });
});
