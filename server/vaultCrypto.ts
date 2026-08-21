export function maskSensitiveValue(value: string, kind: string): string {
  const normalized = value.trim();
  if (!normalized) return "••••••••";
  if (kind === "bank_card") {
    const digits = normalized.replace(/\D/g, "");
    return digits.length >= 4 ? `•••• •••• •••• ${digits.slice(-4)}` : "•••• ••••";
  }
  if (kind === "recovery_code") return "•••• ••••";
  const end = normalized.length > 3 ? normalized.slice(-3) : "•••";
  return `••••••${end}`;
}

export function isSafeFileName(name: string): string {
  const cleaned = name.replace(/[^\w.\-\u0600-\u06ff]/g, "_").slice(0, 180);
  return cleaned || "ملف";
}
