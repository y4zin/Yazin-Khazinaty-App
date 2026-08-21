import { describe, expect, it } from "vitest";
import { preferencesSaveInput } from "./preferencesInput";

describe("preferencesSaveInput", () => {
  const base = { appName: "خزينتي", defaultView: "list" as const, autoLockMinutes: 15 };

  it("accepts a saved location preference and preserves its explicit value", () => {
    expect(preferencesSaveInput.parse({ ...base, locationEnabled: 0 }).locationEnabled).toBe(0);
    expect(preferencesSaveInput.parse({ ...base, locationEnabled: 1 }).locationEnabled).toBe(1);
  });

  it("rejects invalid location preference values", () => {
    expect(() => preferencesSaveInput.parse({ ...base, locationEnabled: 2 })).toThrow();
  });
});
