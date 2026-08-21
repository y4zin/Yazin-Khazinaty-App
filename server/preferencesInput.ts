import { z } from "zod";

export const preferencesSaveInput = z.object({
  appName: z.string().trim().min(1).max(120),
  defaultView: z.enum(["list", "kanban"]),
  autoLockMinutes: z.number().int().min(1).max(120),
  language: z.enum(["ar", "en", "de", "fa", "zh"]).optional(),
  guideDismissed: z.number().int().min(0).max(1).optional(),
  locationEnabled: z.number().int().min(0).max(1).optional(),
  vaultRecoveryJson: z.string().max(20_000).nullable().optional(),
});
