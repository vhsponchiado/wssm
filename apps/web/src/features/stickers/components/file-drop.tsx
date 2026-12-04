import { AnimatePresence, motion } from "motion/react";
import { FileAudio, ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FileDropProps {
  kind: "media" | "audio";
  file: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
}

const copy = {
  media: { title: "Arraste uma imagem ou vídeo", hint: "JPG, PNG, GIF, MP4, MOV, WebM · até 80 MB", accept: "image/*,video/*", Icon: ImagePlus },
  audio: { title: "Arraste um áudio (opcional)", hint: "MP3, M4A, OGG, WAV · usa só os 10 primeiros segundos", accept: "audio/*", Icon: FileAudio },
} as const;

export function FileDrop({ kind, file, onChange, disabled }: FileDropProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const { title, hint, accept, Icon } = copy[kind];

  function pick(files: FileList | null) {
    const next = files?.[0];
    if (!next) return;
    const ok = kind === "audio" ? /^audio\//.test(next.type) || /\.(mp3|m4a|ogg|wav|aac|flac)$/i.test(next.name) : /^(image|video)\//.test(next.type) || /\.(heic|heif|mkv|3gp)$/i.test(next.name);
    if (ok) onChange(next);
  }

  return (
    <div
      onDragOver={(event) => { event.preventDefault(); if (!disabled) setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => { event.preventDefault(); setOver(false); if (!disabled) pick(event.dataTransfer.files); }}
      className={cn(
        "relative rounded-lg border border-dashed p-6 text-center transition-colors",
        over ? "border-primary bg-primary/10" : "border-input bg-muted/60 hover:bg-muted/60",
        disabled && "opacity-60",
      )}
    >
      <input ref={input} type="file" accept={accept} hidden disabled={disabled} onChange={(event) => { pick(event.target.files); event.target.value = ""; }} />
      <AnimatePresence mode="wait" initial={false}>
        {file ? (
          <motion.div key="file" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex items-center gap-3 text-left">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary/15 text-primary-strong"><Icon /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{file.name}</span>
              <span className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
            </span>
            <Button type="button" variant="ghost" size="icon" aria-label="Remover arquivo" disabled={disabled} onClick={() => onChange(null)}><X /></Button>
          </motion.div>
        ) : (
          <motion.button key="empty" type="button" disabled={disabled} onClick={() => input.current?.click()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex w-full cursor-pointer flex-col items-center gap-2 outline-none">
            <motion.span animate={over ? { scale: 1.15, y: -3 } : { scale: 1, y: 0 }} className="grid size-12 place-items-center rounded-full bg-muted text-primary-strong"><Icon className="size-5" /></motion.span>
            <span className="text-sm font-medium">{title}</span>
            <span className="text-xs text-muted-foreground">{hint} · <span className="text-primary-strong underline-offset-4 hover:underline">ou escolha</span></span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
