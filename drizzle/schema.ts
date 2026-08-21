import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/** Core identity table supplied by the project template. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  color: varchar("color", { length: 16 }).notNull().default("#7C6CFA"),
  icon: varchar("icon", { length: 48 }).notNull().default("tag"),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const emailAccounts = mysqlTable("emailAccounts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  address: varchar("address", { length: 320 }).notNull(),
  loginName: varchar("loginName", { length: 320 }),
  encryptedPassword: text("encryptedPassword"),
  cryptoIv: varchar("cryptoIv", { length: 96 }),
  cryptoSalt: varchar("cryptoSalt", { length: 96 }),
  notes: text("notes"),
  categoryId: int("categoryId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const bookmarks = mysqlTable("bookmarks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  url: text("url").notNull(),
  icon: varchar("icon", { length: 48 }).notNull().default("link"),
  description: text("description"),
  categoryId: int("categoryId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const storedFiles = mysqlTable("storedFiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  storageKey: varchar("storageKey", { length: 600 }).notNull(),
  fileUrl: text("fileUrl").notNull(),
  mimeType: varchar("mimeType", { length: 160 }).notNull().default("application/octet-stream"),
  sizeBytes: int("sizeBytes").notNull().default(0),
  folder: varchar("folder", { length: 180 }).notNull().default("عام"),
  categoryId: int("categoryId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 220 }).notNull(),
  details: text("details"),
  status: mysqlEnum("status", ["pending", "in_progress", "completed"]).notNull().default("pending"),
  priority: mysqlEnum("priority", ["low", "medium", "high"]).notNull().default("medium"),
  dueAt: timestamp("dueAt"),
  categoryId: int("categoryId"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const calendarEvents = mysqlTable("calendarEvents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 220 }).notNull(),
  details: text("details"),
  eventDate: varchar("eventDate", { length: 10 }).notNull(),
  endDate: varchar("endDate", { length: 10 }),
  type: mysqlEnum("type", ["event", "reminder", "appointment", "birthday"]).notNull().default("event"),
  color: varchar("color", { length: 16 }).notNull().default("#7C6CFA"),
  categoryId: int("categoryId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const savedPlaces = mysqlTable("savedPlaces", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 220 }).notNull(),
  address: text("address"),
  latitude: varchar("latitude", { length: 32 }).notNull(),
  longitude: varchar("longitude", { length: 32 }).notNull(),
  kind: mysqlEnum("kind", ["home", "work", "favorite", "restaurant", "travel", "custom"]).notNull().default("custom"),
  notes: text("notes"),
  tagsJson: text("tagsJson"),
  googleMapsUrl: text("googleMapsUrl"),
  categoryId: int("categoryId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const memories = mysqlTable("memories", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 220 }).notNull(),
  body: text("body"),
  memoryDate: varchar("memoryDate", { length: 10 }).notNull(),
  mediaJson: text("mediaJson"),
  folder: varchar("folder", { length: 180 }).notNull().default("ذكريات عامة"),
  mood: mysqlEnum("mood", ["joy", "calm", "love", "achievement", "reflection"]).notNull().default("joy"),
  placeId: int("placeId"),
  categoryId: int("categoryId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const trips = mysqlTable("trips", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  destination: varchar("destination", { length: 220 }).notNull(),
  startDate: varchar("startDate", { length: 10 }).notNull(),
  endDate: varchar("endDate", { length: 10 }).notNull(),
  notes: text("notes"),
  coverImageUrl: text("coverImageUrl"),
  linksJson: text("linksJson"),
  mediaJson: text("mediaJson"),
  categoryId: int("categoryId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const vaultEntries = mysqlTable("vaultEntries", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  kind: mysqlEnum("kind", ["password", "bank_card", "secure_note", "recovery_code", "identity"]).notNull().default("secure_note"),
  encryptedValue: text("encryptedValue").notNull(),
  cryptoIv: varchar("cryptoIv", { length: 96 }).notNull(),
  cryptoSalt: varchar("cryptoSalt", { length: 96 }).notNull(),
  maskedValue: varchar("maskedValue", { length: 120 }).notNull().default("••••••••"),
  notes: text("notes"),
  categoryId: int("categoryId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const userPreferences = mysqlTable("userPreferences", {
  userId: int("userId").primaryKey(),
  appName: varchar("appName", { length: 120 }).notNull().default("خزينتي"),
  defaultView: mysqlEnum("defaultView", ["list", "kanban"]).notNull().default("list"),
  autoLockMinutes: int("autoLockMinutes").notNull().default(15),
  language: varchar("language", { length: 8 }).notNull().default("ar"),
  guideDismissed: int("guideDismissed").notNull().default(0),
  locationEnabled: int("locationEnabled").notNull().default(1),
  vaultRecoveryJson: text("vaultRecoveryJson"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type EmailAccount = typeof emailAccounts.$inferSelect;
export type Bookmark = typeof bookmarks.$inferSelect;
export type StoredFile = typeof storedFiles.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type SavedPlace = typeof savedPlaces.$inferSelect;
export type Memory = typeof memories.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type VaultEntry = typeof vaultEntries.$inferSelect;
export type UserPreference = typeof userPreferences.$inferSelect;
