import { motion } from "motion/react";

export function Progress({ value, label }: { value: number | null; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value === null ? undefined : Math.round(value * 100)} className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
      {value === null ? (
        <motion.div className="h-full w-1/3 rounded-full bg-primary" animate={{ x: ["-100%", "300%"] }} transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }} />
      ) : (
        <motion.div className="h-full rounded-full bg-primary" animate={{ width: `${value * 100}%` }} transition={{ ease: "easeOut", duration: 0.2 }} />
      )}
    </div>
  );
}
