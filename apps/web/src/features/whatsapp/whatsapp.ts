import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";

import { request } from "@/lib/api";

const stateSchema = z.object({
  connection: z.enum(["disconnected", "connecting", "qr", "open"]),
  qrDataUrl: z.string().nullable(),
  pairingCode: z.string().nullable(),
  selfJid: z.string().nullable(),
  lastError: z.string().nullable(),
  hasAuth: z.boolean(),
  history: z.array(z.string()).optional(),
}).loose();
const logSchema = z.object({ t: z.string(), message: z.string() });
export type WhatsAppState = z.infer<typeof stateSchema>;
export interface LogEntry { t: string; message: string }

const actionSchema = z.object({ ok: z.literal(true) }).loose();

/** Assina `/api/v1/whatsapp/events` (SSE). O EventSource reconecta sozinho; o cookie de admin vai junto. */
export function useWhatsAppEvents(enabled: boolean) {
  const [state, setState] = useState<WhatsAppState>();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const source = new EventSource("/api/v1/whatsapp/events", { withCredentials: true });
    source.onopen = () => setLive(true);
    source.onerror = () => setLive(false);
    source.addEventListener("status", (event) => {
      const parsed = stateSchema.safeParse(JSON.parse((event as MessageEvent<string>).data));
      if (!parsed.success) return;
      setState(parsed.data);
      setLive(true);
      if (parsed.data.history) setLogs(parsed.data.history.map((message) => ({ t: "", message })));
    });
    source.addEventListener("log", (event) => {
      const parsed = logSchema.safeParse(JSON.parse((event as MessageEvent<string>).data));
      if (parsed.success) setLogs((previous) => [parsed.data, ...previous].slice(0, 30));
    });
    return () => source.close();
  }, [enabled]);

  return { state, logs, live };
}

export function useWhatsAppActions() {
  const connect = useMutation({ mutationFn: () => request("/whatsapp/connect", actionSchema, { method: "POST" }) });
  const disconnect = useMutation({ mutationFn: () => request("/whatsapp/disconnect", actionSchema, { method: "POST" }) });
  const pair = useMutation({ mutationFn: (phone: string) => request("/whatsapp/pairing-code", actionSchema.extend({ pretty: z.string() }), { json: { phone } }) });
  return { connect, disconnect, pair };
}
