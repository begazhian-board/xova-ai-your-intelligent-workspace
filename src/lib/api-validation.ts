import { z } from "zod";

const role = z.enum(["user", "assistant"]);
const attachment = z
  .object({
    name: z.string().max(512),
    mime: z.string().max(128),
    kind: z.enum(["image", "text", "data", "unsupported"]),
    text: z.string().max(120_000).optional(),
    // Only inline images: remote URLs would let the provider fetch attacker-selected hosts.
    dataUrl: z
      .string()
      .max(12_000_000)
      .regex(/^data:image\/(?:png|jpeg|jpg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i)
      .optional(),
  })
  .refine((value) => value.kind !== "image" || Boolean(value.dataUrl), "Image data required");

export const chatBodySchema = z.object({
  messages: z
    .array(
      z.object({
        role,
        content: z.string().max(120_000),
        attachments: z.array(attachment).max(10).optional(),
      }),
    )
    .min(1)
    .max(100),
  mode: z.enum(["instant", "reasoning", "research", "vision", "coding", "engineering"]).optional(),
  personality: z.string().max(64).optional(),
  customPersonality: z.string().max(10_000).nullable().optional(),
  responseStyle: z.string().max(64).optional(),
  language: z.enum(["en", "ar"]).optional(),
  preferredName: z.string().max(512).nullable().optional(),
  generateTitle: z.boolean().optional(),
});

export const imageBodySchema = z.object({
  prompt: z.string().trim().min(1).max(2000),
  aspect: z.enum(["1:1", "3:2", "2:3"]).optional(),
  quality: z.enum(["standard", "premium"]).optional(),
});

export const coderBodySchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
  files: z
    .array(
      z.object({
        path: z
          .string()
          .regex(/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,80}$/)
          .refine((path) => !path.includes("..")),
        content: z.string().max(300_000),
      }),
    )
    .max(20)
    .optional(),
  history: z
    .array(z.object({ role, text: z.string().max(120_000) }))
    .max(100)
    .optional(),
});
