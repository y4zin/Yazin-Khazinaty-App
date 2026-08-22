import type { Express } from "express";
import express from "express";
import multer from "multer";
import { storedFiles } from "../drizzle/schema";
import { nanoid } from "nanoid";
import { requireDb } from "./db";
import { storagePut } from "./storage";
import { sdk } from "./_core/sdk";
import { isSafeFileName } from "./vaultCrypto";

const uploadLimitBytes = 100 * 1024 * 1024;
const multipartUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: uploadLimitBytes, files: 50, fields: 8 },
});

function header(req: express.Request, name: string) {
  const value = req.header(name);
  return value ? decodeURIComponent(value) : "";
}

function formFolder(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 180) : "عام";
}

function formCategoryId(value: unknown) {
  const raw = typeof value === "string" ? value : "";
  return /^\d+$/.test(raw) ? Number(raw) : null;
}

async function persistUpload(userId: number, file: { originalname: string; mimetype: string; buffer: Buffer }, folder: string, categoryId: number | null) {
  const name = isSafeFileName(file.originalname);
  const mimeType = file.mimetype || "application/octet-stream";
  const fileKey = `users/${userId}/files/${nanoid(12)}-${name}`;
  const { key, url } = await storagePut(fileKey, file.buffer, mimeType);
  const db = await requireDb();
  await db.insert(storedFiles).values({
    userId,
    name,
    folder,
    categoryId,
    mimeType,
    sizeBytes: file.buffer.length,
    storageKey: key,
    fileUrl: url,
  });
  return { name, key, url, sizeBytes: file.buffer.length, mimeType };
}

function multipartError(error: unknown) {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") return "يوجد ملف يتجاوز السعة العملية للرفع المباشر (100 ميغابايت للملف الواحد).";
    if (error.code === "LIMIT_FILE_COUNT") return "يمكن رفع حتى 50 ملفاً في الدفعة الواحدة.";
  }
  return "تعذر قراءة ملفات الرفع. تأكد من الملفات ثم حاول مجدداً.";
}

async function uploadBatch(files: Express.Multer.File[], userId: number, folder: string, categoryId: number | null) {
  const results: Array<Record<string, unknown>> = new Array(files.length);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(3, files.length) }, async () => {
    while (nextIndex < files.length) {
      const index = nextIndex;
      nextIndex += 1;
      const file = files[index];
      try {
        const stored = await persistUpload(userId, file, folder, categoryId);
        results[index] = { index, name: stored.name, status: "success", file: { index, ...stored } };
      } catch (error) {
        console.error("[Upload] Multipart file failed", error);
        results[index] = { index, name: isSafeFileName(file.originalname), status: "failed", error: "تعذر حفظ هذا الملف. حاول مرة أخرى." };
      }
    }
  });
  await Promise.all(workers);
  return results;
}

function authenticateUpload(req: express.Request, res: express.Response, next: express.NextFunction) {
  void sdk.authenticateRequest(req).then(user => {
    res.locals.uploadUser = user;
    next();
  }).catch(() => res.status(401).json({ error: "يلزم تسجيل الدخول لرفع الملفات." }));
}

export function registerBinaryUploadRoute(app: Express) {
  // This standard multipart route is used by every frontend upload entry point.
  app.post("/api/uploads", authenticateUpload, (req, res, next) => {
    multipartUpload.array("files", 50)(req, res, error => {
      if (error) return res.status(400).json({ error: multipartError(error) });
      next();
    });
  }, async (req, res) => {
    const files = Array.isArray(req.files) ? req.files : [];
    if (!files.length) return res.status(400).json({ error: "اختر ملفاً واحداً على الأقل." });
    try {
      const user = res.locals.uploadUser as { id: number };
      const results = await uploadBatch(files, user.id, formFolder(req.body?.folder), formCategoryId(req.body?.categoryId));
      const successful = results.filter(item => item.status === "success").length;
      return res.status(successful ? 201 : 502).json({ results });
    } catch (error) {
      console.error("[Upload] Multipart batch failed", error);
      return res.status(500).json({ error: "تعذر بدء رفع هذه الدفعة. حاول مجدداً." });
    }
  });

  // Keep the legacy endpoint for any existing open page, but all new calls use /api/uploads.
  const parseBinaryBody = express.raw({ type: "application/octet-stream", limit: "100mb" });
  app.post("/api/uploads/binary", (req, res, next) => {
    parseBinaryBody(req, res, error => {
      if (!error) return next();
      const status = typeof (error as { status?: number }).status === "number" ? (error as { status: number }).status : 400;
      const message = status === 413 ? "حجم الملف يتجاوز السعة العملية للرفع المباشر (100 ميغابايت للملف الواحد)." : "تعذر قراءة بيانات الملف المرفوع.";
      return res.status(status).json({ error: message });
    });
  }, authenticateUpload, async (req, res) => {
    try {
      const name = header(req, "x-vault-file-name");
      const mimeType = header(req, "x-vault-mime-type") || "application/octet-stream";
      const folder = header(req, "x-vault-folder") || "عام";
      const categoryRaw = header(req, "x-vault-category-id");
      const categoryId = /^\d+$/.test(categoryRaw) ? Number(categoryRaw) : null;
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) return res.status(400).json({ error: "لم تصل بيانات الملف." });
      const user = res.locals.uploadUser as { id: number };
      const stored = await persistUpload(user.id, { originalname: name, mimetype: mimeType, buffer: body }, folder, categoryId);
      return res.status(201).json(stored);
    } catch (error) {
      console.error("[Upload] Binary upload failed", error);
      return res.status(500).json({ error: "تعذر رفع الملف. حاول مرة أخرى أو اختر ملفاً أصغر." });
    }
  });
}
