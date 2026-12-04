import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-primary/25 text-primary-strong",
  warning: "bg-warning/25 text-amber-800",
  danger: "bg-destructive/10 text-destructive",
  accent: "bg-accent/10 text-accent",
  ink: "bg-white/10 text-ink-foreground",
} as const;

export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: keyof typeof tones }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone], className)} {...props} />;
}
