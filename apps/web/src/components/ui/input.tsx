import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-11 w-full min-w-0 rounded-xl border border-input bg-card px-4 text-sm font-medium shadow-xs transition-all outline-none placeholder:font-normal placeholder:text-muted-foreground/70 focus-visible:border-foreground/40 focus-visible:ring-4 focus-visible:ring-ring/30 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
