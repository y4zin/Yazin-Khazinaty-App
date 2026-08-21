import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function anonymousContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("protected vault procedures", () => {
  it("يرفض قراءة المهام دون جلسة مصادقة", async () => {
    const caller = appRouter.createCaller(anonymousContext());
    await expect(caller.tasks.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("يرفض تعديل المهمة دون جلسة مصادقة", async () => {
    const caller = appRouter.createCaller(anonymousContext());
    await expect(caller.tasks.updateStatus({ id: 1, status: "completed" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("يرفض تعديل الرحلة وحذف عنصر الخزنة دون جلسة مصادقة", async () => {
    const caller = appRouter.createCaller(anonymousContext());
    await expect(caller.trips.update({ id: 1, title: "رحلة", destination: "بغداد", startDate: "2026-08-21", endDate: "2026-08-22", links: [], media: [], categoryId: null })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.vault.delete({ id: 1 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("يرفض تعديل بيانات الملف دون جلسة مصادقة", async () => {
    const caller = appRouter.createCaller(anonymousContext());
    await expect(caller.files.move({ id: 1, name: "مستند.pdf", folder: "عمل", categoryId: null })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
