import { AnimatePresence, motion } from "motion/react";
import { KeyRound, Link2, Loader2, LogOut, Power, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLogin, useLogout, useSession } from "@/features/access/access";
import { errorMessage } from "@/lib/api";
import { useWhatsAppActions, useWhatsAppEvents } from "./whatsapp";

const labels = { disconnected: "Desconectado", connecting: "Conectando…", qr: "Aguardando leitura do QR", open: "Conectado" } as const;
const tones = { disconnected: "danger", connecting: "warning", qr: "warning", open: "success" } as const;

function LoginCard() {
  const login = useLogin();
  const [password, setPassword] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    try { await login.mutateAsync(password); } catch (error) { toast.error(errorMessage(error)); }
  }
  return (
    <Card className="mx-auto w-full max-w-sm">
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid size-11 place-items-center rounded-full bg-primary/30 text-primary-strong"><ShieldCheck /></div>
        <div><h1 className="text-3xl">Área do administrador</h1><p className="text-sm text-muted-foreground">Entre para conectar o WhatsApp.</p></div>
        <Input type="password" autoComplete="current-password" placeholder="Senha" value={password} onChange={(event) => setPassword(event.target.value)} autoFocus />
        <Button variant="default" disabled={!password || login.isPending}>{login.isPending && <Loader2 className="animate-spin" />}Entrar</Button>
      </form>
    </Card>
  );
}

function Panel() {
  const logout = useLogout();
  const { state, logs, live } = useWhatsAppEvents(true);
  const { connect, disconnect, pair } = useWhatsAppActions();
  const [phone, setPhone] = useState("");
  const connection = state?.connection ?? "disconnected";

  async function run(action: () => Promise<unknown>) {
    try { await action(); } catch (error) { toast.error(errorMessage(error)); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="grid content-start gap-5">
        <div className="flex items-center justify-between gap-3">
          <div><h1 className="text-3xl">WhatsApp</h1><p className="truncate text-sm text-muted-foreground">{state?.selfJid ?? "Nenhuma conta conectada"}</p></div>
          <Badge tone={tones[connection]}><span className="size-1.5 rounded-full bg-current" />{labels[connection]}</Badge>
        </div>

        <div className="grid min-h-[22rem] place-items-center rounded-2xl bg-ink p-4 text-ink-foreground">
          <AnimatePresence mode="wait">
            {state?.qrDataUrl ? (
              <motion.img key={state.qrDataUrl} src={state.qrDataUrl} alt="QR Code do WhatsApp" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="size-72 rounded-lg bg-white p-2" />
            ) : state?.pairingCode ? (
              <motion.div key="pair" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center"><p className="mb-2 text-sm text-ink-foreground/70">Digite este código no WhatsApp</p><p className="font-mono text-4xl font-semibold tracking-widest text-primary">{state.pairingCode}</p></motion.div>
            ) : (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid justify-items-center gap-2 text-center text-sm text-ink-foreground/70">
                {connection === "open" ? <Smartphone className="size-10 text-primary" /> : <QrCode className="size-10" />}
                {connection === "open" ? "Sessão ativa. Qualquer visitante pode enviar figurinhas por esta conta." : connection === "connecting" ? "Gerando o QR Code…" : "Clique em Conectar para gerar o QR Code."}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {state?.lastError && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{state.lastError}</p>}

        <div className="flex flex-wrap gap-2">
          <Button disabled={connection === "open" || connect.isPending} onClick={() => run(() => connect.mutateAsync())}>{connect.isPending ? <Loader2 className="animate-spin" /> : <Link2 />}Conectar</Button>
          <Button variant="destructive" disabled={(!state?.hasAuth && connection === "disconnected") || disconnect.isPending} onClick={() => run(() => disconnect.mutateAsync())}><Power />Desconectar e apagar sessão</Button>
        </div>

        {connection !== "open" && (
          <form className="grid gap-2 border-t pt-5" onSubmit={(event) => { event.preventDefault(); void run(() => pair.mutateAsync(phone)); }}>
            <label className="text-sm font-medium" htmlFor="pair-phone">Ou conecte por código (com DDI)</label>
            <div className="flex gap-2"><Input id="pair-phone" inputMode="tel" placeholder="5511999999999" value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, ""))} /><Button type="submit" variant="secondary" disabled={phone.length < 10 || pair.isPending}><KeyRound />Gerar</Button></div>
          </form>
        )}
      </Card>

      <Card className="grid content-start gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl">Atividade</h2>
          <div className="flex items-center gap-2">
            <Badge tone={live ? "success" : "warning"}>{live ? "ao vivo" : "reconectando…"}</Badge>
            <Button size="sm" variant="ghost" onClick={() => logout.mutate()}><LogOut />Sair</Button>
          </div>
        </div>
        <ul className="grid max-h-[32rem] gap-1.5 overflow-y-auto font-mono text-xs">
          <AnimatePresence initial={false}>
            {logs.length === 0 && <li className="text-muted-foreground">Nenhuma atividade ainda.</li>}
            {logs.map((entry, index) => (
              <motion.li key={`${entry.t}-${entry.message}-${index}`} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="rounded-md bg-muted/60 px-3 py-2">
                {entry.t && <span className="mr-2 text-muted-foreground">{new Date(entry.t).toLocaleTimeString("pt-BR")}</span>}{entry.message}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </Card>
    </div>
  );
}

export function AdminPage() {
  const session = useSession();
  if (session.isPending) return <div className="grid place-items-center py-24"><Loader2 className="animate-spin text-muted-foreground" /></div>;
  return session.data?.role === "admin" ? <Panel /> : <LoginCard />;
}
