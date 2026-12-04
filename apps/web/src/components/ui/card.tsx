import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-2xl border bg-card p-6 shadow-[0_1px_2px_oklch(0.2_0.03_262/0.05),0_12px_32px_-16px_oklch(0.2_0.03_262/0.18)]", className)} {...props} />;
}
