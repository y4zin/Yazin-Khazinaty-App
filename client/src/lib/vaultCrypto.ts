function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    const chunk = bytes.subarray(index, Math.min(index + 0x8000, bytes.length));
    for (let byteIndex = 0; byteIndex < chunk.length; byteIndex += 1) binary += String.fromCharCode(chunk[byteIndex]);
  }
  return btoa(binary);
}

function base64ToBytes(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

async function keyFromPassphrase(passphrase: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: Uint8Array.from(salt).buffer as ArrayBuffer, iterations: 210000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptVaultValue(value: string, passphrase: string) {
  if (passphrase.length < 8) throw new Error("اجعل رمز الخزنة 8 أحرف على الأقل.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFromPassphrase(passphrase, salt);
  const clear = new TextEncoder().encode(value);
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv: Uint8Array.from(iv).buffer as ArrayBuffer }, key, clear.buffer as ArrayBuffer);
  return { encryptedValue: bytesToBase64(new Uint8Array(encrypted)), cryptoIv: bytesToBase64(iv), cryptoSalt: bytesToBase64(salt) };
}

export async function decryptVaultValue(ciphertext: string, iv: string, salt: string, passphrase: string) {
  const key = await keyFromPassphrase(passphrase, base64ToBytes(salt));
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: Uint8Array.from(base64ToBytes(iv)).buffer as ArrayBuffer }, key, Uint8Array.from(base64ToBytes(ciphertext)).buffer as ArrayBuffer);
  return new TextDecoder().decode(clear);
}

type RecoveryEnvelope = { encryptedValue: string; cryptoIv: string; cryptoSalt: string };
type RecoveryBundle = { version: 1; entries: RecoveryEnvelope[] };

/** لا تحفظ كلمة المرور ولا رموز المستخدم؛ كل رمز يغلّفها بقفل AES-GCM مستقل. */
export async function createVaultRecoveryBundle(masterPassword: string, recoveryCodes: string[]) {
  if (masterPassword.length < 8) throw new Error("اجعل رمز الخزنة 8 أحرف على الأقل.");
  const codes = Array.from(new Set(recoveryCodes.map(code => code.trim()).filter(Boolean)));
  if (!codes.length) throw new Error("اكتب رمز وصول واحداً على الأقل للخزنة.");
  if (codes.length > 5) throw new Error("يمكنك حفظ خمسة رموز وصول كحد أقصى.");
  if (codes.some(code => code.length < 8)) throw new Error("اجعل كل رمز وصول من 8 أحرف على الأقل.");
  const entries = await Promise.all(codes.map(async code => encryptVaultValue(masterPassword, code)));
  return { serializedBundle: JSON.stringify({ version: 1, entries } satisfies RecoveryBundle), codeCount: codes.length };
}

export async function recoverVaultPassphrase(serializedBundle: string, recoveryCode: string) {
  let bundle: RecoveryBundle;
  try { bundle = JSON.parse(serializedBundle) as RecoveryBundle; } catch { throw new Error("سجل الاسترداد غير صالح."); }
  if (bundle.version !== 1 || !Array.isArray(bundle.entries)) throw new Error("سجل الاسترداد غير صالح.");
  for (const entry of bundle.entries) {
    try { return await decryptVaultValue(entry.encryptedValue, entry.cryptoIv, entry.cryptoSalt, recoveryCode.trim()); } catch { /* جرّب الغلاف التالي */ }
  }
  throw new Error("رمز الاسترداد غير صحيح أو لم يعد صالحاً.");
}

export function maskSensitiveValue(value: string, kind: string) {
  const normalized = value.trim();
  if (!normalized) return "••••••••";
  if (kind === "bank_card") {
    const digits = normalized.replace(/\D/g, "");
    return digits.length >= 4 ? `•••• •••• •••• ${digits.slice(-4)}` : "•••• ••••";
  }
  return `••••••${normalized.length > 3 ? normalized.slice(-3) : "•••"}`;
}

export async function fileToBase64(file: File) {
  const buffer = await file.arrayBuffer();
  return bytesToBase64(new Uint8Array(buffer));
}
