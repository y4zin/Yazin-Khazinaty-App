import { COOKIE_NAME } from "@shared/const";

export type UploadedMedia = {
  index: number;
  name: string;
  url: string;
  key: string;
  sizeBytes: number;
  mimeType: string;
};

export type UploadResult =
  | { index: number; name: string; status: "success"; file: UploadedMedia }
  | { index: number; name: string; status: "failed"; error: string };

type UploadBatchOptions = {
  folder: string;
  categoryId?: number | null;
};

function sessionToken() {
  try {
    const raw = sessionStorage.getItem("manus-cookie");
    const prefix = `${COOKIE_NAME}=`;
    return raw?.split(";").find(part => part.trim().startsWith(prefix))?.trim().slice(prefix.length) || "";
  } catch {
    return "";
  }
}

function readableError(status: number, raw: string) {
  try {
    const payload = raw ? JSON.parse(raw) as { error?: string } : {};
    if (payload.error) return payload.error;
  } catch {
    // The fallback below deliberately keeps gateway HTML outside the UI.
  }
  if (status === 401) return "يلزم ربط حسابك مرة واحدة قبل حفظ الملفات السحابية.";
  if (status === 413) return "يوجد ملف يتجاوز سعة الرفع العملية (100 ميغابايت للملف الواحد).";
  return "تعذر الوصول إلى خدمة الرفع. لم تُحفظ هذه الدفعة.";
}

export async function uploadMediaBatch(files: File[], options: UploadBatchOptions): Promise<UploadResult[]> {
  if (!files.length) return [];
  const body = new FormData();
  body.set("folder", options.folder.trim() || "عام");
  if (options.categoryId) body.set("categoryId", String(options.categoryId));
  for (const file of files) body.append("files", file, file.name);

  const token = sessionToken();
  const response = await fetch("/api/uploads", {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    headers: token ? { "x-vault-session": token } : undefined,
    body,
  });
  const raw = await response.text();
  try {
    const payload = JSON.parse(raw) as { results?: UploadResult[] };
    if (Array.isArray(payload.results)) return payload.results;
    if (!response.ok) throw new Error(readableError(response.status, raw));
    throw new Error();
  } catch {
    if (!response.ok) throw new Error(readableError(response.status, raw));
    throw new Error("استجابة الرفع غير مكتملة. لم تُحفظ هذه الدفعة.");
  }
}
