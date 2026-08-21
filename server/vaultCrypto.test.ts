import { describe, expect, it } from "vitest";
import { isSafeFileName, maskSensitiveValue } from "./vaultCrypto";

describe("maskSensitiveValue", () => {
  it("يعرض آخر أربعة أرقام فقط لرقم البطاقة", () => {
    expect(maskSensitiveValue("4111 1111 1111 1234", "bank_card")).toBe("•••• •••• •••• 1234");
  });

  it("لا يعيد النص الحساس لكلمات المرور", () => {
    const original = "my-secret-password";
    const result = maskSensitiveValue(original, "password");
    expect(result).not.toContain("my-secret");
    expect(result).toBe("••••••ord");
  });
});

describe("isSafeFileName", () => {
  it("يزيل الرموز الخطرة من اسم الملف مع الحفاظ على الامتدادات", () => {
    expect(isSafeFileName("../../خطة صيف 2026?.pdf")).toBe(".._.._خطة_صيف_2026_.pdf");
  });
});
