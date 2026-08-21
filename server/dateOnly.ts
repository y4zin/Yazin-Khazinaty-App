export function parseDateOnlyAtUtcNoon(value?: string | null) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00.000Z`);
  }
  const result = new Date(value);
  if (Number.isNaN(result.getTime())) throw new Error("تاريخ الاستحقاق غير صالح.");
  return result;
}
