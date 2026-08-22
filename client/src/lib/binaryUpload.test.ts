import { afterEach, describe, expect, it, vi } from "vitest";
import { binaryUploadHeaders, isRetryableUploadStatus, uploadBinaryFile } from "./binaryUpload";

describe("طبقة الرفع الثنائية الموحدة", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("تعيد المحاولة تلقائياً عند رفض بوابة الرفع ثم تقبل النتيجة الناجحة", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("<html>رفض مؤقت</html>", { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ key: "users/1/files/photo.jpg", url: "/manus-storage/photo.jpg", name: "photo.jpg", sizeBytes: 12 }), { status: 201, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    const file = { name: "photo.jpg", type: "image/jpeg" } as File;

    await expect(uploadBinaryFile(file, { folder: "ذكريات", retryDelays: [0] })).resolves.toMatchObject({ url: "/manus-storage/photo.jpg", name: "photo.jpg" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("لا يعيد المحاولة عند رفض مصادقة واضح", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "يلزم تسجيل الدخول لرفع الملفات." }), { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    const file = { name: "private.pdf", type: "application/pdf" } as File;

    await expect(uploadBinaryFile(file, { folder: "عام", retryDelays: [0, 0] })).rejects.toThrow("يلزم تسجيل الدخول");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("يصنف حالات بوابة الرفع العابرة كحالات قابلة لإعادة المحاولة", () => {
    expect(isRetryableUploadStatus(403)).toBe(true);
    expect(isRetryableUploadStatus(503)).toBe(true);
    expect(isRetryableUploadStatus(401)).toBe(false);
    expect(isRetryableUploadStatus(413)).toBe(false);
  });

  it("لا يضع ترويسة Authorization التي تسبب رفض بعض بوابات الهاتف", () => {
    const headers = binaryUploadHeaders({ name: "test.jpg", type: "image/jpeg" } as File, "ذكريات");
    expect(headers.Authorization).toBeUndefined();
    expect(headers["x-vault-file-name"]).toBe(encodeURIComponent("test.jpg"));
  });
});
