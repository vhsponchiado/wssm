import { motion } from "motion/react";
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, FileVideo, Loader2, Send, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SentArt, WhatsAppOfflineArt } from "@/components/illustrations";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useSession } from "@/features/access/access";
import { errorMessage } from "@/lib/api";
import { FileDrop } from "./components/file-drop";
import { PhoneField } from "./components/phone-field";
import { Step } from "./components/step";
import { StickerPreview } from "./components/sticker-preview";
import { useStickers } from "./stickers";

const specs = [
  { icon: FileVideo, label: "Imagem, GIF ou vídeo" },
  { icon: Clock, label: "Até 10 segundos" },
  { icon: Sparkles, label: "WebP 512 × 512" },
];

export function StickersPage() {
  const session = useSession();
  const { prepare, send, progress } = useStickers();
  const [step, setStep] = useState(0);
  const [media, setMedia] = useState<File | null>(null);
  const [audio, setAudio] = useState<File | null>(null);
  const [to, setTo] = useState("");
  const [alsoSilent, setAlsoSilent] = useState(false);

  const prepared = prepare.data ?? null;
  const connected = session.data?.whatsappConnected ?? false;
  const validPhone = /^\d{10,11}$/.test(to);
  const sent = send.isSuccess;
  const state = (index: number) => (index < step ? "done" : index === step ? "active" : "todo");

  function invalidate() { prepare.reset(); send.reset(); }

  async function generate() {
    if (!media) return;
    send.reset();
    try {
      await prepare.mutateAsync({ media, audio });
      setStep(2);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  async function submit() {
    if (!prepared || !validPhone) return;
    try {
      await send.mutateAsync({ id: prepared.id, to: `55${to}`, alsoSilent });
      toast.success("Figurinha enviada!");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  function restart() { invalidate(); setMedia(null); setAudio(null); setTo(""); setStep(0); }

  return (
    <div className="grid gap-12">
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid max-w-3xl gap-6">
        <span className="w-fit rounded-full border bg-card px-3 py-1 text-xs font-semibold tracking-wide text-muted-foreground shadow-xs">
          <span className="mr-2 inline-block size-1.5 rounded-full bg-primary-strong align-middle" />Figurinhas com som para WhatsApp
        </span>
        <h1 className="text-5xl leading-[1.02] sm:text-7xl">
          Figurinhas que <span className="relative inline-block italic"><span className="relative z-10">falam</span><span aria-hidden className="absolute inset-x-[-0.1em] bottom-[0.08em] z-0 h-[0.38em] -skew-x-6 rounded-sm bg-primary" /></span>.
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">Transforme uma imagem ou vídeo em figurinha animada, junte um som e envie direto para o WhatsApp de quem você quiser.</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted-foreground">
          {specs.map(({ icon: Icon, label }) => <li key={label} className="flex items-center gap-2"><Icon className="size-4 text-primary-strong" />{label}</li>)}
        </ul>
      </motion.section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="grid gap-3">
          <Step index={1} title="Mídia" state={state(0)} summary={media?.name} onEdit={() => setStep(0)}>
            <p className="-mt-1 text-sm text-muted-foreground">Escolha a imagem, GIF ou vídeo que vira a figurinha.</p>
            <FileDrop kind="media" file={media} onChange={(file) => { setMedia(file); invalidate(); }} />
            <div><Button disabled={!media} onClick={() => setStep(1)}>Continuar <ArrowRight /></Button></div>
          </Step>

          <Step index={2} title="Som" state={state(1)} summary={prepared ? (prepared.hasAudio ? `${prepared.audioSeconds.toFixed(1)} s de áudio` : "Sem áudio") : audio?.name} onEdit={() => setStep(1)}>
            <p className="-mt-1 text-sm text-muted-foreground">Opcional. Sem áudio, usamos o som do vídeo, se houver.</p>
            <FileDrop kind="audio" file={audio} disabled={prepare.isPending} onChange={(file) => { setAudio(file); invalidate(); }} />
            {prepare.isPending && (
              <div className="grid gap-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-2"><Loader2 className="size-4 animate-spin" />{progress !== null && progress < 1 ? "Enviando arquivos…" : "Convertendo para figurinha…"}</span>
                <Progress label="Progresso" value={progress !== null && progress < 1 ? progress : null} />
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="ghost" disabled={prepare.isPending} onClick={() => setStep(0)}>Voltar</Button>
              <Button disabled={!media || prepare.isPending} onClick={generate}>Gerar figurinha <ArrowRight /></Button>
            </div>
          </Step>

          <Step index={3} title="Envio" state={prepared ? state(2) : "todo"}>
            {prepared && (
              <>
                <p className="-mt-1 text-sm text-muted-foreground">Toque na prévia para ouvir antes de enviar.</p>
                {!connected && (
                  <div className="flex items-center gap-4 rounded-xl bg-warning/20 p-3 text-sm text-amber-900">
                    <WhatsAppOfflineArt className="hidden w-24 shrink-0 sm:block" />
                    <p className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" />O WhatsApp do administrador está desconectado. Peça para conectar em /admin.</p>
                  </div>
                )}
                {prepared.warnings.length > 0 && (
                  <ul className="grid gap-1 rounded-xl bg-muted p-3 text-xs text-muted-foreground">{prepared.warnings.map((warning) => <li key={warning}>• {warning}</li>)}</ul>
                )}
                <PhoneField value={to} onChange={setTo} disabled={send.isPending || sent} />
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground">
                  <input type="checkbox" className="size-4 rounded accent-[var(--ink)]" checked={alsoSilent} disabled={send.isPending || sent} onChange={(event) => setAlsoSilent(event.target.checked)} />
                  Enviar também uma cópia sem som
                </label>
                {sent ? (
                  <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="grid justify-items-center gap-3 rounded-xl bg-primary/20 p-4 text-center">
                    <SentArt className="max-w-40" />
                    <p className="flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="size-4 text-primary-strong" />Encaminhada! A entrega ainda não foi confirmada.</p>
                    <Button size="sm" variant="secondary" onClick={restart}>Criar outra figurinha</Button>
                  </motion.div>
                ) : (
                  <div>
                    <Button variant="brand" size="lg" disabled={!validPhone || !connected || send.isPending} onClick={submit}>
                      {send.isPending ? <Loader2 className="animate-spin" /> : <Send />}{send.isPending ? "Enviando…" : "Enviar figurinha"}
                    </Button>
                  </div>
                )}
              </>
            )}
          </Step>
        </div>
        <StickerPreview key={prepared?.id ?? "empty"} prepared={prepared} />
      </div>
    </div>
  );
}
