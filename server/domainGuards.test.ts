import { describe, expect, it } from "vitest";
import { assertRecordOwnership, taskCompletedAt } from "./domainGuards";

describe("assertRecordOwnership", () => {
  it("يسمح بالوصول إلى سجل المالك نفسه", () => {
    expect(() => assertRecordOwnership(7, 7)).not.toThrow();
  });

  it("يرفض الوصول إلى سجل يخص مستخدماً آخر", () => {
    expect(() => assertRecordOwnership(7, 8)).toThrow("لا تملك صلاحية الوصول");
  });
});

describe("taskCompletedAt", () => {
  it("يثبت وقت الإكمال فقط للحالة المكتملة", () => {
    const now = new Date("2026-08-21T12:00:00.000Z");
    expect(taskCompletedAt("completed", now)).toEqual(now);
    expect(taskCompletedAt("pending", now)).toBeNull();
    expect(taskCompletedAt("in_progress", now)).toBeNull();
  });
});
