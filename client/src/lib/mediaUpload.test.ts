import { afterEach, describe, expect, it, vi } from "vitest";
import { uploadMediaBatch } from "./mediaUpload";

describe("رفع الوسائط بالنموذج القياسي", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("يرسل الملفات كلها في طلب multipart واحد ويقرأ نتيجة كل ملف", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      results: [
        { index: 0, name: "first.jpg", status: "success", file: { index: 0, name: "first.jpg", url: "/manus-storage/first.jpg", key: "first", sizeBytes: 12, mimeType: "image/jpeg" } },
        { index: 1, name: "clip.mp4", status: "failed", error: "تعذر رفع الفيديو." },
      ],
    }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const files = [
      Object.assign(new Blob(["image"], { type: "image/jpeg" }), { name: "first.jpg" }),
      Object.assign(new Blob(["video"], { type: "video/mp4" }), { name: "clip.mp4" }),
    ] as File[];
    const results = await uploadMediaBatch(files, { folder: "ذكريات" });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/uploads");
    expect(fetchMock.mock.calls[0][1].body).toBeInstanceOf(FormData);
    expect(results).toHaveLength(2);
    expect(results[0].status).toBe("success");
    expect(results[1].status).toBe("failed");
  });

  it("يعرض رسالة آمنة عند رفض البوابة لدفعة كاملة", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>Forbidden</html>", { status: 403 })));
    const file = Object.assign(new Blob(["video"], { type: "video/mp4" }), { name: "clip.mp4" }) as File;
    await expect(uploadMediaBatch([file], { folder: "ذكريات" })).rejects.toThrow("تعذر الوصول إلى خدمة الرفع");
  });
});
