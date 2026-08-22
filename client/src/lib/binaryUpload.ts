import { COOKIE_NAME } from "@shared/const";

export type BinaryUploadResult = {
  key: string;
  url: string;
  name: string;
  sizeBytes: number;
};

type UploadOptions = {
  folder: string;
  categoryId?: number | null;
  retryDelays?: number[];
  onRetry?: (attempt: number, totalAttempts: number) => void;
};

type UploadFailure = Error & { status?: number; retryable?: boolean };

const defaultRetryDelays = [900, 1800];

function sessionToken() {
  try {
    const raw = sessionStorage.getItem("manus-cookie");
    const prefix = `${COOKIE_NAME}=`;
    return raw?.split(";").find(part => part.trim().startsWith(prefix))?.trim().slice(prefix.length) || "";
  } catch {
    return "";
  }
}

function encodeHeaderValue(value: string) {
  return encodeURIComponent(value);
}

export function binaryUploadHeaders(file: File, folder: string, categoryId?: number | null) {
  const headers: Record<string, string> = {
    "content-type": "application/octet-stream",
    "cache-control": "no-store",
    "x-vault-file-name": encodeHeaderValue(file.name),
    "x-vault-mime-type": encodeHeaderValue(file.type || "application/octet-stream"),
    "x-vault-folder": encodeHeaderValue(folder),
    "x-vault-category-id": categoryId ? String(categoryId) : "",
  };
  const token = sessionToken();
  // لا نستخدم Authorization: Bearer هنا: بوابة الهاتف قد تحظر طلبات رفع ثنائية
  // متتابعة بهذه الترويسة. الخادم يتحقق من الترويسة المخصصة بنفس رمز الجلسة.
  if (token) headers["x-vault-session"] = token;
  return headers;
}

export function isRetryableUploadStatus(status?: number) {
  return status === 0 || status === 403 || status === 408 || status === 425 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

export function uploadFailureMessage(status?: number, serverMessage?: string) {
  if (serverMessage) return serverMessage;
  if (status === 401) return "يلزم ربط الحساب مرة واحدة من الإعدادات قبل تخزين الملفات السحابية.";
  if (status === 413) return "حجم الملف يتجاوز السعة العملية للرفع المباشر (100 ميغابايت للملف الواحد).";
  if (status === 403) return "رفضت بوابة الرفع الطلب مؤقتاً. أُعيدت المحاولة تلقائياً.";
  if (status && status >= 500) return "خدمة الرفع غير متاحة مؤقتاً. أُعيدت المحاولة تلقائياً.";
  return "تعذر إتمام الرفع بسبب اتصال مؤقت. لم يُحفظ هذا الملف.";
}

function createFailure(message: string, status?: number): UploadFailure {
  const error = new Error(message) as UploadFailure;
  error.status = status;
  error.retryable = isRetryableUploadStatus(status);
  return error;
}

async function parseResponse(response: Response): Promise<BinaryUploadResult> {
  const raw = await response.text();
  let payload: Partial<BinaryUploadResult> & { error?: string } = {};
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    if (!response.ok) throw createFailure(uploadFailureMessage(response.status), response.status);
    throw createFailure("تعذر التحقق من استجابة الرفع. لم يُحفظ هذا الملف.", response.status);
  }
  if (!response.ok) throw createFailure(uploadFailureMessage(response.status, payload.error), response.status);
  if (!payload.url || !payload.key || !payload.name || typeof payload.sizeBytes !== "number") {
    throw createFailure("استجابة الرفع ناقصة. لم يُحفظ هذا الملف.", response.status);
  }
  return payload as BinaryUploadResult;
}

function sleep(milliseconds: number) {
  return new Promise<void>(resolve => setTimeout(resolve, milliseconds));
}

export async function uploadBinaryFile(file: File, options: UploadOptions): Promise<BinaryUploadResult> {
  const retryDelays = options.retryDelays ?? defaultRetryDelays;
  let lastFailure: UploadFailure | undefined;

  for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
    try {
      const response = await fetch("/api/uploads/binary", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        redirect: "error",
        headers: binaryUploadHeaders(file, options.folder, options.categoryId),
        body: file,
      });
      return await parseResponse(response);
    } catch (caught) {
      const failure = caught instanceof Error ? caught as UploadFailure : createFailure("تعذر إتمام الرفع بسبب اتصال مؤقت.", 0);
      failure.status ??= 0;
      failure.retryable ??= isRetryableUploadStatus(failure.status);
      lastFailure = failure;
      if (!failure.retryable || attempt === retryDelays.length) throw failure;
      options.onRetry?.(attempt + 2, retryDelays.length + 1);
      await sleep(retryDelays[attempt]);
    }
  }

  throw lastFailure || createFailure("تعذر إتمام الرفع بسبب اتصال مؤقت.", 0);
}
