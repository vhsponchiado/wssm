import { motion } from "motion/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Ilustrações flat no estilo das telas de referência. Usam só as variáveis do tema
 * (verde-limão, azul-marinho, rosa, roxo e amarelo), então acompanham a paleta.
 */
const ink = "var(--foreground)";
const lime = "var(--primary)";
const limeDeep = "var(--primary-strong)";
const pink = "var(--destructive)";
const violet = "var(--accent)";
const sun = "var(--warning)";
const paper = "var(--card)";
const mist = "oklch(0.93 0.015 265)";

function Canvas({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <svg viewBox="0 0 240 200" role="img" aria-label={label} className={cn("h-auto w-full max-w-60", className)} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="120" cy="180" rx="78" ry="8" fill={ink} opacity=".07" />
      {children}
    </svg>
  );
}

const Float = ({ children, delay = 0, dy = 5 }: { children: ReactNode; delay?: number; dy?: number }) => (
  <motion.g animate={{ y: [0, -dy, 0] }} transition={{ repeat: Infinity, duration: 3.2, ease: "easeInOut", delay }}>{children}</motion.g>
);

const Cross = ({ x, y, color = pink }: { x: number; y: number; color?: string }) => (
  <path d={`M${x - 4} ${y - 4}l8 8m0-8l-8 8`} stroke={color} strokeWidth="3" />
);

/** Servidor fora do ar. */
export function ServerDownArt({ className }: { className?: string }) {
  return (
    <Canvas className={className} label="Servidor fora do ar">
      <rect x="62" y="26" width="92" height="140" rx="14" fill={mist} stroke={ink} strokeWidth="3" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="72" y={38 + i * 42} width="72" height="32" rx="8" fill={paper} stroke={ink} strokeWidth="2.5" />
          <circle cx="84" cy={54 + i * 42} r="4" fill={i === 1 ? pink : lime} />
          <path d={`M96 ${48 + i * 42}h38M96 ${54 + i * 42}h38M96 ${60 + i * 42}h24`} stroke={ink} strokeWidth="2.5" opacity=".35" />
        </g>
      ))}
      <Float delay={0.4}>
        <path d="M150 62a16 16 0 0 1 30-8 14 14 0 0 1 26 8 12 12 0 0 1-4 23h-48a12 12 0 0 1-4-23z" fill={paper} stroke={ink} strokeWidth="3" />
        <circle cx="178" cy="72" r="11" fill={pink} />
        <path d="M173.500 67.500l9 9m0-9l-9 9" stroke="#fff" strokeWidth="3" />
      </Float>
      <Float delay={1} dy={7}><rect x="22" y="70" width="30" height="24" rx="6" fill={sun} stroke={ink} strokeWidth="3" transform="rotate(-8 37 82)" /><path d="M29 80h14M29 87h9" stroke={ink} strokeWidth="2.5" transform="rotate(-8 37 82)" /></Float>
      <Cross x={34} y={36} /><Cross x={196} y={118} color={violet} /><Cross x={46} y={140} color={violet} />
    </Canvas>
  );
}

/** Página não encontrada. */
export function NotFoundArt({ className }: { className?: string }) {
  return (
    <Canvas className={className} label="Página não encontrada">
      <rect x="54" y="26" width="104" height="136" rx="14" fill={paper} stroke={ink} strokeWidth="3" />
      <path d="M70 52h48M70 66h72M70 80h56" stroke={ink} strokeWidth="3" opacity=".25" />
      <text x="66" y="136" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="34" fill={violet}>404</text>
      <Float dy={6} delay={0.3}>
        <circle cx="160" cy="92" r="27" fill={lime} fillOpacity=".25" stroke={ink} strokeWidth="4" />
        <path d="M180 112l24 26" stroke={ink} strokeWidth="9" />
        <path d="M153 84a8 8 0 1 1 10 8c-3 1-3 3-3 6" stroke={ink} strokeWidth="4" />
        <circle cx="160" cy="107" r="2.500" fill={ink} />
      </Float>
      <circle cx="34" cy="64" r="7" fill={pink} opacity=".5" /><circle cx="206" cy="52" r="5" fill={sun} /><Cross x={40} y={140} color={violet} />
    </Canvas>
  );
}

function Phone({ children }: { children?: ReactNode }) {
  return (
    <g>
      <rect x="72" y="18" width="96" height="156" rx="20" fill={ink} />
      <rect x="78" y="24" width="84" height="144" rx="15" fill={paper} />
      <rect x="108" y="29" width="24" height="5" rx="2.500" fill={ink} opacity=".85" />
      {children}
    </g>
  );
}

/** WhatsApp desconectado. */
export function WhatsAppOfflineArt({ className }: { className?: string }) {
  return (
    <Canvas className={className} label="WhatsApp desconectado">
      <Phone>
        <rect x="88" y="52" width="48" height="30" rx="12" fill={mist} />
        <rect x="104" y="92" width="48" height="30" rx="12" fill={lime} fillOpacity=".5" />
        <path d="M96 62h30M96 70h18M112 102h30M112 110h16" stroke={ink} strokeWidth="3" opacity=".3" />
        <path d="M106 142a24 24 0 0 1 28 0M112 150a15 15 0 0 1 16 0" stroke={ink} strokeWidth="3.500" opacity=".35" />
        <circle cx="120" cy="157" r="3" fill={ink} opacity=".35" />
      </Phone>
      <Float dy={4}>
        <circle cx="168" cy="44" r="19" fill={pink} stroke={paper} strokeWidth="4" />
        <path d="M161 37l14 14m0-14l-14 14" stroke="#fff" strokeWidth="4" />
      </Float>
      <Float delay={0.8} dy={7}><rect x="30" y="86" width="26" height="26" rx="8" fill={sun} stroke={ink} strokeWidth="3" /><path d="M38 99h10" stroke={ink} strokeWidth="3" /></Float>
      <Cross x={200} y={110} color={violet} /><circle cx="44" cy="40" r="5" fill={violet} opacity=".5" />
    </Canvas>
  );
}

/** Figurinha enviada com sucesso. */
export function SentArt({ className }: { className?: string }) {
  return (
    <Canvas className={className} label="Figurinha enviada">
      <Phone>
        <rect x="90" y="48" width="44" height="26" rx="11" fill={mist} />
        <motion.g initial={{ scale: 0.7 }} animate={{ scale: [0.7, 1.08, 1] }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.15 }} style={{ transformOrigin: "128px 112px" }}>
          <rect x="100" y="84" width="56" height="56" rx="16" fill={lime} stroke={ink} strokeWidth="3" />
          <circle cx="119" cy="107" r="3.500" fill={ink} /><circle cx="138" cy="107" r="3.500" fill={ink} />
          <path d="M116 120a14 14 0 0 0 26 0" stroke={ink} strokeWidth="3.500" />
        </motion.g>
        <path d="M162 100a14 14 0 0 1 0 22" stroke={limeDeep} strokeWidth="3.500" opacity=".0" />
      </Phone>
      <Float dy={4} delay={0.2}>
        <path d="M178 96a16 16 0 0 1 0 28M188 88a28 28 0 0 1 0 44" stroke={violet} strokeWidth="4" />
      </Float>
      <Float dy={4}>
        <circle cx="62" cy="50" r="20" fill={limeDeep} stroke={paper} strokeWidth="4" />
        <path d="M53 50l7 7 12-14" stroke="#fff" strokeWidth="4.500" />
      </Float>
      <rect x="32" y="108" width="9" height="9" rx="2" fill={pink} transform="rotate(20 36 112)" /><rect x="196" y="56" width="9" height="9" rx="2" fill={sun} transform="rotate(-18 200 60)" /><circle cx="48" cy="150" r="5" fill={violet} opacity=".6" /><Cross x={204} y={150} color={limeDeep} />
    </Canvas>
  );
}
