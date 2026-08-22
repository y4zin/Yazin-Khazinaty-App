import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  bookmarks,
  calendarEvents,
  categories,
  emailAccounts,
  memories,
  savedPlaces,
  storedFiles,
  tasks,
  trips,
  userPreferences,
  vaultEntries,
} from "../drizzle/schema";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getCategories, getPreferences, removeCategory, requireDb } from "./db";
import { storagePut } from "./storage";
import { assertRecordOwnership, taskCompletedAt } from "./domainGuards";
import { isSafeFileName } from "./vaultCrypto";
import { parseDateOnlyAtUtcNoon } from "./dateOnly";
import { preferencesSaveInput } from "./preferencesInput";

const categoryInput = z.object({
  name: z.string().trim().min(1).max(120),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#7C6CFA"),
  icon: z.string().trim().min(1).max(48).default("tag"),
  description: z.string().trim().max(1000).nullable().optional(),
});

const securePayload = z.object({
  encryptedValue: z.string().min(1),
  cryptoIv: z.string().min(1).max(96),
  cryptoSalt: z.string().min(1).max(96),
});

const placeInput = z.object({
  name: z.string().trim().min(1).max(220), address: z.string().trim().max(5000).nullable().optional(), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180),
  kind: z.enum(["home", "work", "favorite", "restaurant", "travel", "custom"]).default("custom"), notes: z.string().trim().max(5000).nullable().optional(), tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]), categoryId: z.number().int().positive().nullable().optional(),
});

export function isAcceptedMediaUrl(value: string) {
  return value.startsWith("/manus-storage/") || /^https?:\/\//i.test(value);
}

const storedMediaUrl = z.string().max(5000).refine(isAcceptedMediaUrl, "رابط الوسيط غير صالح.");

const memoryInput = z.object({
  title: z.string().trim().min(1).max(220), body: z.string().trim().max(5000).nullable().optional(), memoryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  media: z.array(z.object({ name: z.string().trim().min(1).max(255), url: storedMediaUrl, mimeType: z.string().max(160) })).max(50).default([]), folder: z.string().trim().min(1).max(180).default("ذكريات عامة"), mood: z.string().trim().min(1).max(80).default("joy"), placeId: z.number().int().positive().nullable().optional(), categoryId: z.number().int().positive().nullable().optional(),
});

function toOptionalDate(value?: string | null) {
  return parseDateOnlyAtUtcNoon(value);
}

function categoryIdField(value?: number | null) {
  return value && value > 0 ? value : null;
}

async function ownedRow(
  table: any,
  userId: number,
  id: number,
) {
  const db = await requireDb();
  const rows = await db.select().from(table).where(and(eq(table.id, id), eq(table.userId, userId))).limit(1);
  if (!rows[0]) throw new Error("العنصر المطلوب غير موجود أو لا تملك صلاحية الوصول إليه.");
  assertRecordOwnership(userId, rows[0].userId);
  return rows[0];
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(COOKIE_NAME, { ...getSessionCookieOptions(ctx.req), maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  categories: router({
    list: protectedProcedure.query(({ ctx }) => getCategories(ctx.user.id)),
    create: protectedProcedure.input(categoryInput).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(categories).values({ ...input, userId: ctx.user.id, description: input.description ?? null });
      return { success: true };
    }),
    update: protectedProcedure.input(categoryInput.extend({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(categories, ctx.user.id, input.id);
      await db.update(categories).set({ name: input.name, color: input.color, icon: input.icon, description: input.description ?? null }).where(and(eq(categories.id, input.id), eq(categories.userId, ctx.user.id)));
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) =>
      removeCategory(ctx.user.id, input.id).then(() => ({ success: true })),
    ),
  }),

  emails: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select({
        id: emailAccounts.id, address: emailAccounts.address, loginName: emailAccounts.loginName,
        notes: emailAccounts.notes, categoryId: emailAccounts.categoryId, createdAt: emailAccounts.createdAt,
        updatedAt: emailAccounts.updatedAt, hasSecret: emailAccounts.encryptedPassword,
      }).from(emailAccounts).where(eq(emailAccounts.userId, ctx.user.id)).orderBy(desc(emailAccounts.createdAt));
    }),
    getSecret: protectedProcedure.input(z.object({ id: z.number().int().positive() })).query(({ ctx, input }) =>
      ownedRow(emailAccounts, ctx.user.id, input.id),
    ),
    create: protectedProcedure.input(z.object({
      address: z.string().email().max(320), loginName: z.string().trim().max(320).nullable().optional(),
      notes: z.string().trim().max(5000).nullable().optional(), categoryId: z.number().int().positive().nullable().optional(),
      secret: securePayload.nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(emailAccounts).values({
        userId: ctx.user.id, address: input.address, loginName: input.loginName ?? null, notes: input.notes ?? null,
        categoryId: categoryIdField(input.categoryId), encryptedPassword: input.secret?.encryptedValue ?? null,
        cryptoIv: input.secret?.cryptoIv ?? null, cryptoSalt: input.secret?.cryptoSalt ?? null,
      });
      return { success: true };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number().int().positive(), address: z.string().email().max(320), loginName: z.string().trim().max(320).nullable().optional(),
      notes: z.string().trim().max(5000).nullable().optional(), categoryId: z.number().int().positive().nullable().optional(), secret: securePayload.optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(emailAccounts, ctx.user.id, input.id);
      const basic = { address: input.address, loginName: input.loginName ?? null, notes: input.notes ?? null, categoryId: categoryIdField(input.categoryId) };
      if (input.secret) {
        await db.update(emailAccounts).set({ ...basic, encryptedPassword: input.secret.encryptedValue, cryptoIv: input.secret.cryptoIv, cryptoSalt: input.secret.cryptoSalt }).where(and(eq(emailAccounts.id, input.id), eq(emailAccounts.userId, ctx.user.id)));
      } else {
        await db.update(emailAccounts).set(basic).where(and(eq(emailAccounts.id, input.id), eq(emailAccounts.userId, ctx.user.id)));
      }
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(emailAccounts).where(and(eq(emailAccounts.id, input.id), eq(emailAccounts.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  bookmarks: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(bookmarks).where(eq(bookmarks.userId, ctx.user.id)).orderBy(desc(bookmarks.createdAt));
    }),
    create: protectedProcedure.input(z.object({
      title: z.string().trim().min(1).max(180), url: z.string().url().max(5000), icon: z.string().trim().max(48).default("link"),
      description: z.string().trim().max(1000).nullable().optional(), categoryId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(bookmarks).values({ ...input, userId: ctx.user.id, categoryId: categoryIdField(input.categoryId), description: input.description ?? null });
      return { success: true };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number().int().positive(), title: z.string().trim().min(1).max(180), url: z.string().url().max(5000), icon: z.string().trim().max(48).default("link"),
      description: z.string().trim().max(1000).nullable().optional(), categoryId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(bookmarks, ctx.user.id, input.id);
      await db.update(bookmarks).set({ title: input.title, url: input.url, icon: input.icon, description: input.description ?? null, categoryId: categoryIdField(input.categoryId) }).where(and(eq(bookmarks.id, input.id), eq(bookmarks.userId, ctx.user.id)));
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(bookmarks).where(and(eq(bookmarks.id, input.id), eq(bookmarks.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  files: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(storedFiles).where(eq(storedFiles.userId, ctx.user.id)).orderBy(desc(storedFiles.createdAt));
    }),
    upload: protectedProcedure.input(z.object({
      name: z.string().min(1).max(255), mimeType: z.string().max(160).default("application/octet-stream"),
      folder: z.string().trim().min(1).max(180).default("عام"), categoryId: z.number().int().positive().nullable().optional(),
      contentBase64: z.string().min(1).max(14000000),
    })).mutation(async ({ ctx, input }) => {
      const bytes = Buffer.from(input.contentBase64, "base64");
      if (bytes.length > 10 * 1024 * 1024) throw new Error("الحد الأقصى للملف هو 10 ميغابايت.");
      const safeName = isSafeFileName(input.name);
      const saved = await storagePut(`${ctx.user.id}/vault/${Date.now()}-${safeName}`, bytes, input.mimeType);
      const db = await requireDb();
      await db.insert(storedFiles).values({
        userId: ctx.user.id, name: input.name, storageKey: saved.key, fileUrl: saved.url, mimeType: input.mimeType,
        sizeBytes: bytes.length, folder: input.folder, categoryId: categoryIdField(input.categoryId),
      });
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(storedFiles).where(and(eq(storedFiles.id, input.id), eq(storedFiles.userId, ctx.user.id)));
      return { success: true };
    }),
    move: protectedProcedure.input(z.object({ id: z.number().int().positive(), name: z.string().trim().min(1).max(255), folder: z.string().trim().min(1).max(180), categoryId: z.number().int().positive().nullable().optional() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(storedFiles, ctx.user.id, input.id);
      await db.update(storedFiles).set({ name: input.name, folder: input.folder, categoryId: categoryIdField(input.categoryId) }).where(and(eq(storedFiles.id, input.id), eq(storedFiles.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  tasks: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(tasks).where(eq(tasks.userId, ctx.user.id)).orderBy(desc(tasks.createdAt));
    }),
    create: protectedProcedure.input(z.object({
      title: z.string().trim().min(1).max(220), details: z.string().trim().max(5000).nullable().optional(),
      status: z.enum(["pending", "in_progress", "completed"]).default("pending"), priority: z.enum(["low", "medium", "high"]).default("medium"),
      dueAt: z.string().nullable().optional(), categoryId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(tasks).values({
        userId: ctx.user.id, title: input.title, details: input.details ?? null, status: input.status, priority: input.priority,
        dueAt: toOptionalDate(input.dueAt), categoryId: categoryIdField(input.categoryId), completedAt: taskCompletedAt(input.status),
      });
      return { success: true };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number().int().positive(), title: z.string().trim().min(1).max(220), details: z.string().trim().max(5000).nullable().optional(),
      status: z.enum(["pending", "in_progress", "completed"]), priority: z.enum(["low", "medium", "high"]), dueAt: z.string().nullable().optional(), categoryId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(tasks, ctx.user.id, input.id);
      await db.update(tasks).set({ title: input.title, details: input.details ?? null, status: input.status, priority: input.priority, dueAt: toOptionalDate(input.dueAt), categoryId: categoryIdField(input.categoryId), completedAt: taskCompletedAt(input.status) }).where(and(eq(tasks.id, input.id), eq(tasks.userId, ctx.user.id)));
      return { success: true };
    }),
    updateStatus: protectedProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["pending", "in_progress", "completed"]) })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.update(tasks).set({ status: input.status, completedAt: taskCompletedAt(input.status) }).where(and(eq(tasks.id, input.id), eq(tasks.userId, ctx.user.id)));
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(tasks).where(and(eq(tasks.id, input.id), eq(tasks.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  calendar: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(calendarEvents).where(eq(calendarEvents.userId, ctx.user.id)).orderBy(calendarEvents.eventDate);
    }),
    create: protectedProcedure.input(z.object({
      title: z.string().trim().min(1).max(220), details: z.string().trim().max(5000).nullable().optional(),
      eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
      type: z.enum(["event", "reminder", "appointment", "birthday"]).default("event"), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#7C6CFA"), categoryId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(calendarEvents).values({ ...input, userId: ctx.user.id, details: input.details ?? null, endDate: input.endDate ?? null, categoryId: categoryIdField(input.categoryId) });
      return { success: true };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number().int().positive(), title: z.string().trim().min(1).max(220), details: z.string().trim().max(5000).nullable().optional(),
      eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
      type: z.enum(["event", "reminder", "appointment", "birthday"]), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/), categoryId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(calendarEvents, ctx.user.id, input.id);
      await db.update(calendarEvents).set({ title: input.title, details: input.details ?? null, eventDate: input.eventDate, endDate: input.endDate ?? null, type: input.type, color: input.color, categoryId: categoryIdField(input.categoryId) }).where(and(eq(calendarEvents.id, input.id), eq(calendarEvents.userId, ctx.user.id)));
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(calendarEvents).where(and(eq(calendarEvents.id, input.id), eq(calendarEvents.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  places: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(savedPlaces).where(eq(savedPlaces.userId, ctx.user.id)).orderBy(desc(savedPlaces.createdAt));
    }),
    create: protectedProcedure.input(placeInput).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${input.latitude},${input.longitude}`;
      await db.insert(savedPlaces).values({ userId: ctx.user.id, name: input.name, address: input.address ?? null, latitude: String(input.latitude), longitude: String(input.longitude), kind: input.kind, notes: input.notes ?? null, tagsJson: JSON.stringify(input.tags), googleMapsUrl, categoryId: categoryIdField(input.categoryId) });
      return { success: true };
    }),
    update: protectedProcedure.input(placeInput.extend({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(savedPlaces, ctx.user.id, input.id);
      const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${input.latitude},${input.longitude}`;
      await db.update(savedPlaces).set({ name: input.name, address: input.address ?? null, latitude: String(input.latitude), longitude: String(input.longitude), kind: input.kind, notes: input.notes ?? null, tagsJson: JSON.stringify(input.tags), googleMapsUrl, categoryId: categoryIdField(input.categoryId) }).where(and(eq(savedPlaces.id, input.id), eq(savedPlaces.userId, ctx.user.id)));
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(savedPlaces).where(and(eq(savedPlaces.id, input.id), eq(savedPlaces.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  memories: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(memories).where(eq(memories.userId, ctx.user.id)).orderBy(desc(memories.memoryDate));
    }),
    create: protectedProcedure.input(memoryInput).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(memories).values({ userId: ctx.user.id, title: input.title, body: input.body ?? null, memoryDate: input.memoryDate, mediaJson: JSON.stringify(input.media), folder: input.folder, mood: input.mood, placeId: input.placeId ?? null, categoryId: categoryIdField(input.categoryId) });
      return { success: true };
    }),
    update: protectedProcedure.input(memoryInput.extend({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(memories, ctx.user.id, input.id);
      await db.update(memories).set({ title: input.title, body: input.body ?? null, memoryDate: input.memoryDate, mediaJson: JSON.stringify(input.media), folder: input.folder, mood: input.mood, placeId: input.placeId ?? null, categoryId: categoryIdField(input.categoryId) }).where(and(eq(memories.id, input.id), eq(memories.userId, ctx.user.id)));
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(memories).where(and(eq(memories.id, input.id), eq(memories.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  trips: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(trips).where(eq(trips.userId, ctx.user.id)).orderBy(desc(trips.startDate));
    }),
    create: protectedProcedure.input(z.object({
      title: z.string().trim().min(1).max(180), destination: z.string().trim().min(1).max(220),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      notes: z.string().trim().max(5000).nullable().optional(), coverImageUrl: z.string().url().max(5000).nullable().optional(),
      links: z.array(z.object({ title: z.string().trim().min(1).max(140), url: z.string().url().max(5000) })).max(20).default([]),
      media: z.array(z.object({ name: z.string().trim().min(1).max(255), url: z.string().url().max(5000), mimeType: z.string().max(160).default("application/octet-stream") })).max(16).default([]),
      categoryId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(trips).values({
        userId: ctx.user.id, title: input.title, destination: input.destination, startDate: input.startDate, endDate: input.endDate,
        notes: input.notes ?? null, coverImageUrl: input.coverImageUrl ?? null, linksJson: JSON.stringify(input.links), mediaJson: JSON.stringify(input.media), categoryId: categoryIdField(input.categoryId),
      });
      return { success: true };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number().int().positive(), title: z.string().trim().min(1).max(180), destination: z.string().trim().min(1).max(220),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), notes: z.string().trim().max(5000).nullable().optional(),
      coverImageUrl: z.string().url().max(5000).nullable().optional(), links: z.array(z.object({ title: z.string().trim().min(1).max(140), url: z.string().url().max(5000) })).max(20).default([]),
      media: z.array(z.object({ name: z.string().trim().min(1).max(255), url: z.string().url().max(5000), mimeType: z.string().max(160).default("application/octet-stream") })).max(16).default([]), categoryId: z.number().int().positive().nullable().optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(trips, ctx.user.id, input.id);
      await db.update(trips).set({ title: input.title, destination: input.destination, startDate: input.startDate, endDate: input.endDate, notes: input.notes ?? null, coverImageUrl: input.coverImageUrl ?? null, linksJson: JSON.stringify(input.links), mediaJson: JSON.stringify(input.media), categoryId: categoryIdField(input.categoryId) }).where(and(eq(trips.id, input.id), eq(trips.userId, ctx.user.id)));
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(trips).where(and(eq(trips.id, input.id), eq(trips.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  vault: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select({
        id: vaultEntries.id, title: vaultEntries.title, kind: vaultEntries.kind, maskedValue: vaultEntries.maskedValue,
        notes: vaultEntries.notes, categoryId: vaultEntries.categoryId, createdAt: vaultEntries.createdAt, updatedAt: vaultEntries.updatedAt,
      }).from(vaultEntries).where(eq(vaultEntries.userId, ctx.user.id)).orderBy(desc(vaultEntries.createdAt));
    }),
    getSecret: protectedProcedure.input(z.object({ id: z.number().int().positive() })).query(({ ctx, input }) =>
      ownedRow(vaultEntries, ctx.user.id, input.id),
    ),
    create: protectedProcedure.input(z.object({
      title: z.string().trim().min(1).max(180), kind: z.enum(["password", "bank_card", "secure_note", "recovery_code", "identity"]).default("secure_note"),
      maskedValue: z.string().trim().min(1).max(120), notes: z.string().trim().max(5000).nullable().optional(),
      categoryId: z.number().int().positive().nullable().optional(), secret: securePayload,
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(vaultEntries).values({
        userId: ctx.user.id, title: input.title, kind: input.kind, maskedValue: input.maskedValue, notes: input.notes ?? null,
        categoryId: categoryIdField(input.categoryId), encryptedValue: input.secret.encryptedValue, cryptoIv: input.secret.cryptoIv, cryptoSalt: input.secret.cryptoSalt,
      });
      return { success: true };
    }),
    update: protectedProcedure.input(z.object({
      id: z.number().int().positive(), title: z.string().trim().min(1).max(180), kind: z.enum(["password", "bank_card", "secure_note", "recovery_code", "identity"]),
      maskedValue: z.string().trim().min(1).max(120), notes: z.string().trim().max(5000).nullable().optional(), categoryId: z.number().int().positive().nullable().optional(), secret: securePayload.optional(),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await ownedRow(vaultEntries, ctx.user.id, input.id);
      const basic = { title: input.title, kind: input.kind, maskedValue: input.maskedValue, notes: input.notes ?? null, categoryId: categoryIdField(input.categoryId) };
      if (input.secret) {
        await db.update(vaultEntries).set({ ...basic, encryptedValue: input.secret.encryptedValue, cryptoIv: input.secret.cryptoIv, cryptoSalt: input.secret.cryptoSalt }).where(and(eq(vaultEntries.id, input.id), eq(vaultEntries.userId, ctx.user.id)));
      } else {
        await db.update(vaultEntries).set(basic).where(and(eq(vaultEntries.id, input.id), eq(vaultEntries.userId, ctx.user.id)));
      }
      return { success: true };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.delete(vaultEntries).where(and(eq(vaultEntries.id, input.id), eq(vaultEntries.userId, ctx.user.id)));
      return { success: true };
    }),
  }),

  preferences: router({
    get: protectedProcedure.query(({ ctx }) => getPreferences(ctx.user.id)),
    save: protectedProcedure.input(preferencesSaveInput).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      await db.insert(userPreferences).values({ userId: ctx.user.id, ...input }).onDuplicateKeyUpdate({ set: { ...input } });
      return { success: true };
    }),
  }),

  backup: router({
    export: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      const [categoryRows, emailRows, bookmarkRows, taskRows, tripRows, eventRows, fileRows] = await Promise.all([
        db.select().from(categories).where(eq(categories.userId, ctx.user.id)),
        db.select({ address: emailAccounts.address, loginName: emailAccounts.loginName, notes: emailAccounts.notes, categoryId: emailAccounts.categoryId }).from(emailAccounts).where(eq(emailAccounts.userId, ctx.user.id)),
        db.select().from(bookmarks).where(eq(bookmarks.userId, ctx.user.id)),
        db.select().from(tasks).where(eq(tasks.userId, ctx.user.id)),
        db.select().from(trips).where(eq(trips.userId, ctx.user.id)),
        db.select().from(calendarEvents).where(eq(calendarEvents.userId, ctx.user.id)),
        db.select({ name: storedFiles.name, mimeType: storedFiles.mimeType, sizeBytes: storedFiles.sizeBytes, folder: storedFiles.folder, categoryId: storedFiles.categoryId }).from(storedFiles).where(eq(storedFiles.userId, ctx.user.id)),
      ]);
      const categoryById = new Map(categoryRows.map(item => [item.id, item.name]));
      return {
        version: 1,
        exportedAt: new Date().toISOString(),
        notice: "لا يحتوي هذا الملف على كلمات المرور أو قيم الخزنة أو بايتات الملفات.",
        categories: categoryRows.map(({ id, userId, createdAt, updatedAt, ...item }) => item),
        emails: emailRows.map(item => ({ ...item, categoryName: item.categoryId ? categoryById.get(item.categoryId) ?? null : null })),
        bookmarks: bookmarkRows.map(item => ({ title: item.title, url: item.url, icon: item.icon, description: item.description, categoryName: item.categoryId ? categoryById.get(item.categoryId) ?? null : null })),
        tasks: taskRows.map(item => ({ title: item.title, details: item.details, status: item.status, priority: item.priority, dueAt: item.dueAt?.toISOString() ?? null, categoryName: item.categoryId ? categoryById.get(item.categoryId) ?? null : null })),
        trips: tripRows.map(item => ({ title: item.title, destination: item.destination, startDate: item.startDate, endDate: item.endDate, notes: item.notes, coverImageUrl: item.coverImageUrl, linksJson: item.linksJson, mediaJson: item.mediaJson, categoryName: item.categoryId ? categoryById.get(item.categoryId) ?? null : null })),
        calendarEvents: eventRows.map(item => ({ title: item.title, details: item.details, eventDate: item.eventDate, endDate: item.endDate, type: item.type, color: item.color, categoryName: item.categoryId ? categoryById.get(item.categoryId) ?? null : null })),
        fileManifest: fileRows.map(item => ({ ...item, categoryName: item.categoryId ? categoryById.get(item.categoryId) ?? null : null })),
      };
    }),
    import: protectedProcedure.input(z.object({
      version: z.number().optional(),
      categories: z.array(categoryInput).max(100).default([]),
      emails: z.array(z.object({ address: z.string().email().max(320), loginName: z.string().max(320).nullable().optional(), notes: z.string().max(5000).nullable().optional(), categoryName: z.string().max(120).nullable().optional() })).max(200).default([]),
      bookmarks: z.array(z.object({ title: z.string().min(1).max(180), url: z.string().url().max(5000), icon: z.string().max(48).default("link"), description: z.string().max(1000).nullable().optional(), categoryName: z.string().max(120).nullable().optional() })).max(300).default([]),
      tasks: z.array(z.object({ title: z.string().min(1).max(220), details: z.string().max(5000).nullable().optional(), status: z.enum(["pending", "in_progress", "completed"]).default("pending"), priority: z.enum(["low", "medium", "high"]).default("medium"), dueAt: z.string().nullable().optional(), categoryName: z.string().max(120).nullable().optional() })).max(300).default([]),
      trips: z.array(z.object({ title: z.string().min(1).max(180), destination: z.string().min(1).max(220), startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), notes: z.string().max(5000).nullable().optional(), coverImageUrl: z.string().url().max(5000).nullable().optional(), linksJson: z.string().max(30000).nullable().optional(), mediaJson: z.string().max(30000).nullable().optional(), categoryName: z.string().max(120).nullable().optional() })).max(100).default([]),
      calendarEvents: z.array(z.object({ title: z.string().min(1).max(220), details: z.string().max(5000).nullable().optional(), eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(), type: z.enum(["event", "reminder", "appointment", "birthday"]).default("event"), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#7C6CFA"), categoryName: z.string().max(120).nullable().optional() })).max(200).default([]),
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDb();
      const currentCategories = await getCategories(ctx.user.id);
      const categoryMap = new Map(currentCategories.map(item => [item.name.trim().toLocaleLowerCase("ar"), item.id]));
      for (const item of input.categories) {
        const key = item.name.trim().toLocaleLowerCase("ar");
        if (!categoryMap.has(key)) { await db.insert(categories).values({ ...item, userId: ctx.user.id, description: item.description ?? null }); }
      }
      const refreshedCategories = await getCategories(ctx.user.id);
      const resolveCategory = (name?: string | null) => name ? refreshedCategories.find(item => item.name.trim().toLocaleLowerCase("ar") === name.trim().toLocaleLowerCase("ar"))?.id ?? null : null;
      for (const item of input.emails) await db.insert(emailAccounts).values({ userId: ctx.user.id, address: item.address, loginName: item.loginName ?? null, notes: item.notes ?? null, categoryId: resolveCategory(item.categoryName) });
      for (const item of input.bookmarks) await db.insert(bookmarks).values({ userId: ctx.user.id, title: item.title, url: item.url, icon: item.icon, description: item.description ?? null, categoryId: resolveCategory(item.categoryName) });
      for (const item of input.tasks) await db.insert(tasks).values({ userId: ctx.user.id, title: item.title, details: item.details ?? null, status: item.status, priority: item.priority, dueAt: toOptionalDate(item.dueAt), categoryId: resolveCategory(item.categoryName), completedAt: taskCompletedAt(item.status) });
      for (const item of input.trips) await db.insert(trips).values({ userId: ctx.user.id, title: item.title, destination: item.destination, startDate: item.startDate, endDate: item.endDate, notes: item.notes ?? null, coverImageUrl: item.coverImageUrl ?? null, linksJson: item.linksJson ?? "[]", mediaJson: item.mediaJson ?? "[]", categoryId: resolveCategory(item.categoryName) });
      for (const item of input.calendarEvents) await db.insert(calendarEvents).values({ userId: ctx.user.id, title: item.title, details: item.details ?? null, eventDate: item.eventDate, endDate: item.endDate ?? null, type: item.type, color: item.color, categoryId: resolveCategory(item.categoryName) });
      return { success: true, imported: input.categories.length + input.emails.length + input.bookmarks.length + input.tasks.length + input.trips.length + input.calendarEvents.length };
    }),
  }),

  dashboard: router({
    overview: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      const [emailRows, linkRows, fileRows, taskRows, tripRows, vaultRows] = await Promise.all([
        db.select().from(emailAccounts).where(eq(emailAccounts.userId, ctx.user.id)),
        db.select().from(bookmarks).where(eq(bookmarks.userId, ctx.user.id)),
        db.select().from(storedFiles).where(eq(storedFiles.userId, ctx.user.id)),
        db.select().from(tasks).where(eq(tasks.userId, ctx.user.id)),
        db.select().from(trips).where(eq(trips.userId, ctx.user.id)),
        db.select().from(vaultEntries).where(eq(vaultEntries.userId, ctx.user.id)),
      ]);
      const activeTasks = taskRows.filter(task => task.status !== "completed");
      return {
        counts: { emails: emailRows.length, bookmarks: linkRows.length, files: fileRows.length, tasks: taskRows.length, trips: tripRows.length, vault: vaultRows.length },
        activeTasks: activeTasks.slice(0, 5),
        storageBytes: fileRows.reduce((total, file) => total + file.sizeBytes, 0),
        recentVault: vaultRows.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 3).map(item => ({ id: item.id, title: item.title, kind: item.kind, updatedAt: item.updatedAt })),
      };
    }),
    search: protectedProcedure.input(z.object({ term: z.string().trim().max(120).default("") })).query(async ({ ctx, input }) => {
      const needle = input.term.toLocaleLowerCase("ar");
      if (!needle) return [];
      const db = await requireDb();
      const [emailRows, linkRows, fileRows, taskRows, tripRows, eventRows, vaultRows] = await Promise.all([
        db.select().from(emailAccounts).where(eq(emailAccounts.userId, ctx.user.id)), db.select().from(bookmarks).where(eq(bookmarks.userId, ctx.user.id)),
        db.select().from(storedFiles).where(eq(storedFiles.userId, ctx.user.id)), db.select().from(tasks).where(eq(tasks.userId, ctx.user.id)),
        db.select().from(trips).where(eq(trips.userId, ctx.user.id)), db.select().from(calendarEvents).where(eq(calendarEvents.userId, ctx.user.id)), db.select().from(vaultEntries).where(eq(vaultEntries.userId, ctx.user.id)),
      ]);
      const contains = (...values: Array<string | null | undefined>) => values.some(value => value?.toLocaleLowerCase("ar").includes(needle));
      return [
        ...emailRows.filter(item => contains(item.address, item.loginName, item.notes)).map(item => ({ id: item.id, type: "emails", title: item.address, subtitle: item.loginName ?? "حساب بريد", categoryId: item.categoryId })),
        ...linkRows.filter(item => contains(item.title, item.url, item.description)).map(item => ({ id: item.id, type: "bookmarks", title: item.title, subtitle: item.url, categoryId: item.categoryId })),
        ...fileRows.filter(item => contains(item.name, item.folder)).map(item => ({ id: item.id, type: "files", title: item.name, subtitle: item.folder, categoryId: item.categoryId })),
        ...taskRows.filter(item => contains(item.title, item.details)).map(item => ({ id: item.id, type: "tasks", title: item.title, subtitle: "مهمة", categoryId: item.categoryId })),
        ...tripRows.filter(item => contains(item.title, item.destination, item.notes)).map(item => ({ id: item.id, type: "trips", title: item.title, subtitle: item.destination, categoryId: item.categoryId })),
        ...eventRows.filter(item => contains(item.title, item.details, item.eventDate)).map(item => ({ id: item.id, type: "calendar", title: item.title, subtitle: item.eventDate, categoryId: item.categoryId })),
        ...vaultRows.filter(item => contains(item.title, item.notes, item.kind)).map(item => ({ id: item.id, type: "vault", title: item.title, subtitle: "معلومة محمية", categoryId: item.categoryId })),
      ].slice(0, 20);
    }),
  }),
});

export type AppRouter = typeof appRouter;
