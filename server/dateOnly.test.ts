import { describe, expect, it } from "vitest";
import { parseDateOnlyAtUtcNoon } from "./dateOnly";

describe("parseDateOnlyAtUtcNoon", () => {
  it("stores a date-only value at noon UTC so it does not drift to the prior calendar day", () => {
    const result = parseDateOnlyAtUtcNoon("2026-08-21");
    expect(result?.toISOString()).toBe("2026-08-21T12:00:00.000Z");
  });

  it("returns null for an empty date", () => {
    expect(parseDateOnlyAtUtcNoon(null)).toBeNull();
  });
});
