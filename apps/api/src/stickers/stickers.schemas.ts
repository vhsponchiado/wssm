import { z } from "zod";

/** Corpo de `POST /stickers/:id/send`. O id da figurinha vem no caminho. */
export const sendBodySchema = z.object({
  to: z.union([z.string().trim().min(1).max(128), z.number().int().positive()]),
  alsoSilent: z.boolean().optional(),
});

export type SendBody = z.infer<typeof sendBodySchema>;
export type SendInput = SendBody & { id: string };
