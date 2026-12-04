import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";

import { request, upload } from "@/lib/api";

const preparedSchema = z.object({
  ok: z.literal(true),
  id: z.string(),
  isAnimated: z.boolean(),
  stickerBytes: z.number(),
  audioSeconds: z.number(),
  hasAudio: z.boolean(),
  warnings: z.array(z.string()),
  preview: z.string(),
  audioUrl: z.string().nullable(),
});
const sentSchema = z.object({
  ok: z.literal(true),
  jid: z.string(),
  results: z.array(z.object({ kind: z.string(), proto: z.object({ hasAudioMessage: z.boolean() }).loose() }).loose()),
});

export type Prepared = z.infer<typeof preparedSchema>;

export function useStickers() {
  const [progress, setProgress] = useState<number | null>(null);
  const prepare = useMutation({
    mutationFn: ({ media, audio }: { media: File; audio: File | null }) => {
      const body = new FormData();
      body.append("media", media);
      if (audio) body.append("audio", audio);
      setProgress(0);
      return upload("/stickers", body, preparedSchema, setProgress);
    },
    onSettled: () => setProgress(null),
  });
  const send = useMutation({
    mutationFn: ({ id, ...body }: { id: string; to: string; alsoSilent: boolean }) => request(`/stickers/${encodeURIComponent(id)}/send`, sentSchema, { json: body }),
  });
  return { prepare, send, progress };
}
