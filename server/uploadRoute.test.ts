import express from "express";
import type { Server } from "node:http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ authenticateRequest: vi.fn(), storagePut: vi.fn(), insertValues: vi.fn() }));

vi.mock("./_core/sdk", () => ({ sdk: { authenticateRequest: mocks.authenticateRequest } }));
vi.mock("./storage", () => ({ storagePut: mocks.storagePut }));
vi.mock("./db", () => ({ requireDb: vi.fn(async () => ({ insert: () => ({ values: mocks.insertValues }) })) }));

import { registerBinaryUploadRoute } from "./uploadRoute";

describe("مسار الرفع الثنائي", () => {
  let server: Server | undefined;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticateRequest.mockRejectedValue(new Error("Unauthenticated"));
    mocks.storagePut.mockResolvedValue({ key: "users/1/files/test.txt", url: "https://storage.example/test.txt" });
    mocks.insertValues.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    if (server) await new Promise<void>(resolve => server?.close(() => resolve()));
    server = undefined;
  });

  it("يعيد خطأ مصادقة JSON بدلاً من HTML عند فشل الرفع", async () => {
    const app = express();
    registerBinaryUploadRoute(app);
    await new Promise<void>(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("لم يبدأ خادم الاختبار.");

    const response = await fetch(`http://127.0.0.1:${address.port}/api/uploads/binary`, {
      method: "POST",
      headers: { "content-type": "application/octet-stream", "x-vault-file-name": "test.txt" },
      body: "hello",
    });

    expect(response.status).toBe(401);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toEqual({ error: "يلزم تسجيل الدخول لرفع الملفات." });
  });

  it("يحفظ ملفاً صالحاً ويرجع بيانات JSON منظمة عند النجاح", async () => {
    mocks.authenticateRequest.mockResolvedValue({ id: 1 });
    const app = express();
    registerBinaryUploadRoute(app);
    await new Promise<void>(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("لم يبدأ خادم الاختبار.");

    const response = await fetch(`http://127.0.0.1:${address.port}/api/uploads/binary`, {
      method: "POST",
      headers: { "content-type": "application/octet-stream", "x-vault-file-name": "note.txt", "x-vault-mime-type": "text/plain" },
      body: "private note",
    });

    expect(response.status).toBe(201);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toMatchObject({ name: "note.txt", sizeBytes: 12, url: "https://storage.example/test.txt" });
    expect(mocks.storagePut).toHaveBeenCalledOnce();
    expect(mocks.insertValues).toHaveBeenCalledOnce();
  });

  it("يقبل دفعة multipart فيها صورة وفيديو ويعيد نتيجة منظمة لكل ملف", async () => {
    mocks.authenticateRequest.mockResolvedValue({ id: 1 });
    const app = express();
    registerBinaryUploadRoute(app);
    await new Promise<void>(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("لم يبدأ خادم الاختبار.");
    const body = new FormData();
    body.set("folder", "ذكريات");
    body.append("files", new Blob(["image-bytes"], { type: "image/jpeg" }), "photo.jpg");
    body.append("files", new Blob(["video-bytes"], { type: "video/mp4" }), "clip.mp4");

    const response = await fetch(`http://127.0.0.1:${address.port}/api/uploads`, { method: "POST", body });
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({ results: [
      { index: 0, name: "photo.jpg", status: "success" },
      { index: 1, name: "clip.mp4", status: "success" },
    ] });
    expect(mocks.storagePut).toHaveBeenCalledTimes(2);
  });
});
