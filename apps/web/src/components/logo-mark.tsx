import { cn } from "@/lib/utils";

/** Marca do WSSM: figurinha descolando com uma onda sonora. Mesmo desenho do favicon. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden>
      <path
        d="M17 5h30a12 12 0 0 1 12 12v21L38 59H17A12 12 0 0 1 5 47V17A12 12 0 0 1 17 5Z"
        fill="var(--primary)"
        stroke="var(--ink)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M59 38 38 59c-.4-6.6.8-11.8 3.8-15.4 3-3.6 8.7-5.5 17.2-5.6Z"
        fill="var(--ink)"
        opacity=".18"
        transform="translate(-2.5 -2.5)"
      />
      <path
        d="M59 38 38 59c-.4-6.6.8-11.8 3.8-15.4 3-3.6 8.7-5.5 17.2-5.6Z"
        fill="#fff"
        stroke="var(--ink)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M16 27v8M24 19v24M32 23v16M40 28v6" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
