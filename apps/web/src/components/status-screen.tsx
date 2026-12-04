import { motion } from "motion/react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";

interface StatusScreenProps {
  art: ReactNode;
  tag: string;
  tone?: "danger" | "warning" | "accent" | "success";
  title: string;
  description: string;
  children?: ReactNode;
}

/** Tela de estado (erro, offline, não encontrado) no estilo das telas de referência. */
export function StatusScreen({ art, tag, tone = "danger", title, description, children }: StatusScreenProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto grid max-w-sm justify-items-center gap-4 py-12 text-center">
      <div className="grid w-full place-items-center">{art}</div>
      <Badge tone={tone}>{tag}</Badge>
      <h1 className="text-5xl leading-none">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      {children && <div className="mt-2 flex w-full flex-col gap-2">{children}</div>}
    </motion.div>
  );
}
