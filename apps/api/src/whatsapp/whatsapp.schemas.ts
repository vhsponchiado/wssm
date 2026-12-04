import { z } from "zod";

export const pairBodySchema = z.object({
  phone: z.union([z.string().min(1).max(64), z.number().int()]),
});
