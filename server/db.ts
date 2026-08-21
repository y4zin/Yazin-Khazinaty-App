import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  bookmarks,
  categories,
  emailAccounts,
  InsertUser,
  storedFiles,
  tasks,
  trips,
  userPreferences,
  users,
  vaultEntries,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("قاعدة البيانات غير متاحة حالياً.");
  return db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId, lastSignedIn: user.lastSignedIn ?? new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: values.lastSignedIn };
  (["name", "email", "loginMethod"] as const).forEach(field => {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  });
  values.role = user.role ?? (user.openId === ENV.ownerOpenId ? "admin" : "user");
  updateSet.role = values.role;
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getCategories(userId: number) {
  const db = await requireDb();
  return db.select().from(categories).where(eq(categories.userId, userId)).orderBy(desc(categories.createdAt));
}

export async function removeCategory(userId: number, categoryId: number) {
  const db = await requireDb();
  const scope = and(eq(categories.id, categoryId), eq(categories.userId, userId));
  await Promise.all([
    db.update(emailAccounts).set({ categoryId: null }).where(and(eq(emailAccounts.userId, userId), eq(emailAccounts.categoryId, categoryId))),
    db.update(bookmarks).set({ categoryId: null }).where(and(eq(bookmarks.userId, userId), eq(bookmarks.categoryId, categoryId))),
    db.update(storedFiles).set({ categoryId: null }).where(and(eq(storedFiles.userId, userId), eq(storedFiles.categoryId, categoryId))),
    db.update(tasks).set({ categoryId: null }).where(and(eq(tasks.userId, userId), eq(tasks.categoryId, categoryId))),
    db.update(trips).set({ categoryId: null }).where(and(eq(trips.userId, userId), eq(trips.categoryId, categoryId))),
    db.update(vaultEntries).set({ categoryId: null }).where(and(eq(vaultEntries.userId, userId), eq(vaultEntries.categoryId, categoryId))),
  ]);
  await db.delete(categories).where(scope);
}

export async function getPreferences(userId: number) {
  const db = await requireDb();
  const rows = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
  if (rows[0]) return rows[0];
  await db.insert(userPreferences).values({ userId });
  const created = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
  return created[0];
}
