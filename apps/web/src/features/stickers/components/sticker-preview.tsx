import { AnimatePresence, motion } from "motion/react";
import { ImageIcon, Pause, Play } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import type { Prepared } from "@/features/stickers/stickers";

const BARS = 36;

/** Barras da forma de onda, deterministas a partir do id (o servidor não envia amostras). */
function waveform(seed: string) {
  let h = 2166136261;
  for (const char of seed) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return Array.from({ length: BARS }, (_, i) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const envelope = Math.sin((i / (BARS - 1)) * Math.PI) * 0.45 + 0.35;
    return Math.min(1, envelope + ((h % 1000) / 1000) * 0.45);
  });
}

/** Palco escuro da prévia. Tocar na figurinha ou no botão reproduz o som. */
export function StickerPreview({ prepared }: { prepared: Prepared | null }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const bars = useMemo(() => waveform(prepared?.id ?? "vazio"), [prepared?.id]);

  function toggle() {
    const element = audio.current;
    if (!element) return;
    if (element.paused) void element.play(); else element.pause();
  }

  return (
    <div className="relative isolate overflow-hidden rounded-3xl bg-ink p-6 text-ink-foreground shadow-[0_30px_60px_-30px_oklch(0.2_0.03_262/0.7)] sm:p-8 lg:sticky lg:top-24">
      <div aria-hidden className="absolute inset-0 -z-10 opacity-60" style={{ backgroundImage: "radial-gradient(oklch(1 0 0 / 0.14) 1px, transparent 1.4px)", backgroundSize: "22px 22px", maskImage: "radial-gradient(70% 60% at 50% 40%, #000, transparent)" }} />
      <div aria-hidden className="absolute -top-24 left-1/2 -z-10 size-72 -translate-x-1/2 rounded-full bg-primary/25 blur-3xl" />

      <div className="flex items-center justify-between text-xs font-medium tracking-[0.14em] text-ink-foreground/50 uppercase">
        <span>Prévia</span>
        <span className="flex items-center gap-1.5"><span className={`size-1.5 rounded-full ${prepared ? "bg-primary" : "bg-white/30"}`} />{prepared ? "Pronta" : "Aguardando"}</span>
      </div>

      <div className="grid min-h-72 place-items-center py-6">
        <AnimatePresence mode="wait">
          {prepared ? (
            <motion.button
              key={prepared.id}
              type="button"
              onClick={toggle}
              disabled={!prepared.audioUrl}
              initial={{ opacity: 0, scale: 0.7, rotate: -8 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.85 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 280, damping: 18 }}
              className="relative cursor-pointer rounded-3xl disabled:cursor-default"
              aria-label={prepared.audioUrl ? (playing ? "Pausar som" : "Tocar som") : "Figurinha sem som"}
            >
              <motion.img
                src={prepared.preview}
                alt="Prévia da figurinha"
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="size-56 rounded-3xl bg-white/[0.04] object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.45)] sm:size-64"
              />
            </motion.button>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid size-56 place-items-center rounded-3xl border border-dashed border-white/20 text-center sm:size-64">
              <span className="grid justify-items-center gap-3 text-sm text-ink-foreground/50"><ImageIcon className="size-7" strokeWidth={1.5} />Sua figurinha<br />aparece aqui</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-4 rounded-2xl bg-white/[0.06] p-3 ring-1 ring-white/10">
        <button type="button" onClick={toggle} disabled={!prepared?.audioUrl} aria-label={playing ? "Pausar som" : "Tocar som"}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground transition-transform hover:scale-105 active:scale-95 disabled:cursor-default disabled:bg-white/15 disabled:text-white/40 disabled:hover:scale-100">
          {playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="size-4 translate-x-px" fill="currentColor" />}
        </button>
        <div className="flex h-10 flex-1 items-center gap-[3px]" aria-hidden>
          {bars.map((value, i) => {
            const played = prepared?.audioUrl ? i / BARS < position : false;
            return (
              <motion.span key={i} className={`w-full rounded-full ${played ? "bg-primary" : "bg-white/25"}`} style={{ height: `${Math.round(18 + value * 82)}%`, originY: 0.5 }}
                animate={playing ? { scaleY: [1, 0.55 + ((i * 37) % 10) / 14, 1] } : { scaleY: 1 }} transition={playing ? { repeat: Infinity, duration: 0.7 + (i % 5) * 0.12, ease: "easeInOut" } : { duration: 0.2 }} />
            );
          })}
        </div>
        <span className="w-10 shrink-0 text-right text-xs tabular-nums text-ink-foreground/60">{prepared?.hasAudio ? `${prepared.audioSeconds.toFixed(1)}s` : "—"}</span>
      </div>

      {prepared?.audioUrl && (
        <audio key={prepared.audioUrl} ref={audio} src={prepared.audioUrl} preload="auto"
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setPosition(0); }}
          onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime / (event.currentTarget.duration || 1))} />
      )}

      <AnimatePresence>
        {prepared && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex flex-wrap gap-2">
            <Badge tone="ink">{prepared.isAnimated ? "Animada" : "Estática"}</Badge>
            <Badge tone="ink">WebP 512×512</Badge>
            <Badge tone="ink">{(prepared.stickerBytes / 1024).toFixed(0)} KB</Badge>
            <Badge tone="ink">{prepared.hasAudio ? "Com som" : "Sem som"}</Badge>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
