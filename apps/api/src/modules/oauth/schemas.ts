import { z } from "zod";
import { dateOfBirth, displayName } from "../auth/schemas.js";

export const PROVIDERS = ["google", "microsoft", "github"] as const;

export const providerParam = z.object({ provider: z.enum(PROVIDERS) });
export const startQuery = z.object({ intent: z.enum(["signup", "login"]).default("login") });
export const callbackQuery = z.object({
  code: z.string().min(1).max(2048).optional(),
  state: z.string().min(1).max(256).optional(),
  error: z.string().max(256).optional(),
});
export const finishBody = z.object({
  dateOfBirth,
  noticeVersion: z.string().max(20),
  name: displayName.optional(),
});
