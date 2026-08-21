import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const state = vi.hoisted(() => ({ stored: null as Record<string, unknown> | null }));

vi.mock("./db", () => ({
  getCategories: vi.fn(async () => []),
  removeCategory: vi.fn(),
  getPreferences: vi.fn(async () => state.stored ?? { userId: 1, appName: "خزينتي", defaultView: "list", autoLockMinutes: 15, language: "ar", guideDismissed: 0, locationEnabled: 1 }),
  requireDb: vi.fn(async () => ({
    insert: () => ({
      values: (values: Record<string, unknown>) => ({
        onDuplicateKeyUpdate: ({ set }: { set: Record<string, unknown> }) => {
          state.stored = { ...(state.stored ?? {}), ...values, ...set };
          return Promise.resolve();
        },
      }),
    }),
  })),
}));

import { appRouter } from "./routers";

function context(): TrpcContext {
  return {
    user: { id: 1, openId: "test-user", name: "Test", email: "test@example.com", loginMethod: "manus", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: {} as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("preferences persistence", () => {
  beforeEach(() => { state.stored = null; });

  it("saves locationEnabled and returns the same value on the next preferences read", async () => {
    const caller = appRouter.createCaller(context());
    await caller.preferences.save({ appName: "خزينتي", defaultView: "list", autoLockMinutes: 15, language: "ar", locationEnabled: 0 });
    const preferences = await caller.preferences.get();
    expect(preferences.locationEnabled).toBe(0);
  });

  it("saves the encrypted recovery bundle and returns it without exposing any vault value", async () => {
    const caller = appRouter.createCaller(context());
    const vaultRecoveryJson = JSON.stringify({ version: 1, entries: [{ encryptedValue: "cipher", cryptoIv: "iv", cryptoSalt: "salt" }] });
    await caller.preferences.save({ appName: "خزينتي", defaultView: "list", autoLockMinutes: 15, language: "ar", vaultRecoveryJson });
    const preferences = await caller.preferences.get();
    expect(preferences.vaultRecoveryJson).toBe(vaultRecoveryJson);
    expect(preferences.vaultRecoveryJson).not.toContain("Vault-Passphrase");
  });
});
