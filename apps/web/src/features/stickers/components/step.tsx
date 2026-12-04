import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface StepProps {
  index: number;
  title: string;
  state: "done" | "active" | "todo";
  summary?: string;
  onEdit?: () => void;
  children: ReactNode;
}

/** Etapa do fluxo: recolhe com um resumo quando concluída e expande quando ativa. */
export function Step({ index, title, state, summary, onEdit, children }: StepProps) {
  const done = state === "done";
  const editable = done && Boolean(onEdit);
  return (
    <motion.section layout="position" aria-current={state === "active" ? "step" : undefined}
      className={cn("rounded-2xl border bg-card transition-[box-shadow,opacity] duration-300", state === "active" ? "shadow-[0_1px_2px_oklch(0.2_0.03_262/0.05),0_16px_40px_-20px_oklch(0.2_0.03_262/0.28)]" : "shadow-xs", state === "todo" && "opacity-55")}>
      <button type="button" disabled={!editable} onClick={onEdit} className={cn("flex w-full items-center gap-4 p-5 text-left", editable && "cursor-pointer")}>
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors", done ? "bg-primary text-primary-foreground" : state === "active" ? "bg-ink text-ink-foreground" : "bg-muted text-muted-foreground")}>
          {done ? <Check className="size-4" strokeWidth={3} /> : index}
        </span>
        <span className="font-display text-2xl leading-none">{title}</span>
        {done && summary && <span className="ml-auto max-w-[45%] truncate text-sm text-muted-foreground">{summary}</span>}
        {editable && <span className="text-xs font-semibold text-primary-strong underline-offset-4 hover:underline">Editar</span>}
      </button>
      <AnimatePresence initial={false}>
        {state === "active" && (
          <motion.div key="body" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }} className="overflow-hidden">
            <div className="grid gap-5 px-5 pb-5 pl-[4.25rem]">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
