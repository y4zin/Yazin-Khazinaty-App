export function assertRecordOwnership(currentUserId: number, recordUserId: number | null | undefined) {
  if (recordUserId !== currentUserId) {
    throw new Error("العنصر المطلوب غير موجود أو لا تملك صلاحية الوصول إليه.");
  }
}

export function taskCompletedAt(status: "pending" | "in_progress" | "completed", now = new Date()) {
  return status === "completed" ? now : null;
}
