import type { Express } from "express";
import express from "express";
import { storedFiles } from "../drizzle/schema";
import { nanoid } from "nanoid";
import { requireDb } from "./db";
import { storagePut } from "./storage";
import { sdk } from "./_core/sdk";
import { isSafeFileName } from "./vaultCrypto";

function header(req: express.Request, name: string) {
  const value = req.header(name);
  return value ? decodeURIComponent(value) : "";
}

export function registerBinaryUploadRoute(app: Express) {
  const parseBinaryBody = express.raw({ type: "application/octet-stream", limit: "100mb" });
  app.post("/api/uploads/binary", (req, res, next) => {
    parseBinaryBody(req, res, error => {
      if (!error) return next();
      const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 400;
      const message = status === 413 ? "حجم الملف يتجاوز السعة العملية للرفع المباشر (100 ميغابايت للملف الواحد)." : "تعذر قراءة بيانات الملف المرفوع.";
      return res.status(status).json({ error: message });
    });
  }, async (req, res) => {
    try {
      let user;
      try {
        user = await sdk.authenticateRequest(req);
      } catch {
        return res.status(401).json({ error: "يلزم تسجيل الدخول لرفع الملفات." });
      }
      if (!user) return res.status(401).json({ error: "يلزم تسجيل الدخول لرفع الملفات." });

      const name = header(req, "x-vault-file-name");
      const mimeType = header(req, "x-vault-mime-type") || "application/octet-stream";
      const folder = header(req, "x-vault-folder") || "عام";
      const categoryRaw = header(req, "x-vault-category-id");
      const categoryId = /^\d+$/.test(categoryRaw) ? Number(categoryRaw) : null;
      const body = req.body;

      if (!Buffer.isBuffer(body) || body.length === 0) return res.status(400).json({ error: "لم تصل بيانات الملف." });
      if (!isSafeFileName(name)) return res.status(400).json({ error: "اسم الملف غير صالح." });

      const fileKey = `users/${user.id}/files/${nanoid(12)}-${name}`;
      const { key, url } = await storagePut(fileKey, body, mimeType);
      const db = await requireDb();
      await db.insert(storedFiles).values({
        userId: user.id,
        name,
        folder,
        categoryId,
        mimeType,
        sizeBytes: body.length,
        storageKey: key,
        fileUrl: url,
      });
      return res.status(201).json({ key, url, name, sizeBytes: body.length });
    } catch (error) {
      console.error("[Upload] Binary upload failed", error);
      return res.status(500).json({ error: "تعذر رفع الملف. حاول مرة أخرى أو اختر ملفاً أصغر." });
    }
  });
}
