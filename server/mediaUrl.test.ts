import { describe, expect, it } from "vitest";
import { isAcceptedMediaUrl } from "./routers";

describe("روابط وسائط الذكريات", () => {
  it("يقبل رابط التخزين الداخلي الناتج من رفع صورة أو فيديو", () => {
    expect(isAcceptedMediaUrl("/manus-storage/users/1/files/video.mp4")).toBe(true);
  });

  it("يبقي الروابط الخارجية الآمنة ورفض القيم غير الصالحة", () => {
    expect(isAcceptedMediaUrl("https://example.com/photo.jpg")).toBe(true);
    expect(isAcceptedMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isAcceptedMediaUrl("video.mp4")).toBe(false);
  });
});
