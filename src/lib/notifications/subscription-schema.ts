import { z } from "zod";

import { isSafePushEndpointSyntax } from "@/lib/notifications/push-endpoint-syntax";

// Browser `PushSubscription.toJSON()` shape. Secrets (p256dh/auth) are stored
// server-side only; never echoed back to clients. Size caps prevent abuse.

const base64Urlish = z
  .string()
  .min(1)
  .max(512)
  .regex(/^[A-Za-z0-9_-]+=*$/, "Kunci subscription tidak valid.");

export const pushSubscriptionSchema = z
  .object({
    endpoint: z
      .string()
      .min(1)
      .max(2000)
      .refine(isSafePushEndpointSyntax, "Endpoint push tidak valid atau tidak aman."),
    expirationTime: z.number().finite().nonnegative().nullable().optional(),
    keys: z
      .object({
        p256dh: base64Urlish,
        auth: base64Urlish,
      })
      .strict(),
  })
  .strict();

export const subscribeRequestSchema = z.object({ subscription: pushSubscriptionSchema }).strict();
export const unsubscribeRequestSchema = z
  .object({ endpoint: z.string().min(1).max(2000) })
  .strict();

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;
export type SubscribeRequest = z.infer<typeof subscribeRequestSchema>;
export type UnsubscribeRequest = z.infer<typeof unsubscribeRequestSchema>;
