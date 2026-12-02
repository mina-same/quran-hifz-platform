import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ── Empty-state doodles ──────────────────────────────────────
 * Original hand-drawn style spot illustrations: round ink strokes in
 * currentColor, a solid gold offset shadow, small motion marks.
 * Pick one from a Tabler icon name with doodleFor(icon). */

export type NdDoodleName =
  | "search" | "people" | "calendar" | "clipboard" | "chart" | "message"
  | "book" | "award" | "mic" | "mosque" | "box";

const INK = { fill: "none", stroke: "currentColor", strokeWidth: 4.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/** Paper surface: card fill + ink outline. */
const PAPER = { ...INK, className: "fill-card" } as const;
/** Offset shadow under a shape. */
const SHADOW = { className: "fill-gold-300 dark:fill-gold-400/40", transform: "translate(6 6)" } as const;

function Sparks({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  const s = flip ? -1 : 1;
  return (
    <g {...INK} strokeWidth={3}>
      <path d={`M${x} ${y} l${7 * s} -7`} />
      <path d={`M${x + 4 * s} ${y + 9} l${10 * s} -2`} />
      <path d={`M${x - 6 * s} ${y - 4} l${1 * s} -10`} />
    </g>
  );
}
function Squiggle({ x, y }: { x: number; y: number }) {
  return <path {...INK} strokeWidth={2.5} d={`M${x} ${y} c4 -8 12 -2 6 4 c-6 6 4 10 8 2`} />;
}

const ART: Record<NdDoodleName, ReactNode> = {
  search: (
    <>
      <path d="M96 80 l22 22" stroke="currentColor" strokeWidth={11} strokeLinecap="round" />
      <path d="M100 84 l14 14" className="stroke-gold-300" strokeWidth={3} strokeDasharray="3 5" strokeLinecap="round" />
      <circle cx="72" cy="56" r="30" {...SHADOW} />
      <circle cx="72" cy="56" r="30" {...PAPER} />
      <path {...INK} strokeWidth={2.5} d="M60 42 l9 9 -7 7 12 7 M69 51 l10 -4" />
      <Sparks x={112} y={26} />
      <Squiggle x={30} y={90} />
    </>
  ),
  people: (
    <>
      <circle cx="80" cy="40" r="15" {...INK} strokeDasharray="6 7" />
      <path {...INK} strokeDasharray="6 7" d="M52 84 q28 -38 56 0" />
      <rect x="44" y="82" width="72" height="20" rx="10" {...SHADOW} />
      <rect x="44" y="82" width="72" height="20" rx="10" {...PAPER} />
      <path {...INK} d="M114 22 q8 -9 15 -1 q4 8 -7 13 v6" />
      <circle cx="122" cy="48" r="2.5" fill="currentColor" />
      <Sparks x={34} y={34} flip />
    </>
  ),
  calendar: (
    <>
      <rect x="42" y="26" width="72" height="72" rx="9" {...SHADOW} />
      <rect x="42" y="26" width="72" height="72" rx="9" {...PAPER} />
      <path d="M42 44 v-9 a9 9 0 0 1 9 -9 h54 a9 9 0 0 1 9 9 v9z" fill="currentColor" />
      <path {...INK} d="M60 18 v16 M96 18 v16" />
      <g fill="currentColor">
        {[56, 72, 88].map((y) => [58, 78].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" />))}
      </g>
      <path {...INK} strokeWidth={3} d="M93 82 l10 10 M103 82 l-10 10" />
      <path {...PAPER} strokeWidth={3} d="M120 40 l16 -4 l3 14 l-4 -2 l-3 3 l-3 -3 l-4 3 z" />
      <Squiggle x={24} y={92} />
    </>
  ),
  clipboard: (
    <>
      <rect x="48" y="24" width="64" height="82" rx="9" {...SHADOW} />
      <rect x="48" y="24" width="64" height="82" rx="9" {...PAPER} />
      <rect x="64" y="16" width="32" height="14" rx="5" fill="currentColor" />
      {[48, 66, 84].map((y) => (
        <g key={y}>
          <rect x="60" y={y - 5} width="10" height="10" rx="2.5" {...INK} strokeWidth={3} />
          <path {...INK} strokeWidth={3} strokeDasharray="7 6" d={`M78 ${y} h22`} />
        </g>
      ))}
      <Sparks x={122} y={30} />
      <Squiggle x={26} y={84} />
    </>
  ),
  chart: (
    <>
      {[{ x: 56, h: 18 }, { x: 78, h: 34 }, { x: 100, h: 10 }].map((b) => (
        <g key={b.x}>
          <rect x={b.x} y={94 - b.h} width="16" height={b.h} rx="3" {...SHADOW} />
          <rect x={b.x} y={94 - b.h} width="16" height={b.h} rx="3" {...PAPER} />
        </g>
      ))}
      <path {...INK} d="M42 20 v76 h86" />
      <path {...INK} strokeWidth={3} strokeDasharray="6 6" d="M52 50 q14 -10 26 0 t26 0 t20 -4" />
      <Sparks x={120} y={28} />
      <Squiggle x={22} y={40} />
    </>
  ),
  message: (
    <>
      <path {...SHADOW} d="M42 28 h76 a10 10 0 0 1 10 10 v34 a10 10 0 0 1 -10 10 h-44 l-16 15 v-15 h-16 a10 10 0 0 1 -10 -10 v-34 a10 10 0 0 1 10 -10z" />
      <path {...PAPER} d="M42 28 h76 a10 10 0 0 1 10 10 v34 a10 10 0 0 1 -10 10 h-44 l-16 15 v-15 h-16 a10 10 0 0 1 -10 -10 v-34 a10 10 0 0 1 10 -10z" />
      <g fill="currentColor"><circle cx="62" cy="55" r="4" /><circle cx="80" cy="55" r="4" /><circle cx="98" cy="55" r="4" /></g>
      <path {...INK} strokeWidth={2.5} d="M126 12 h8 l-8 9 h8 M140 4 h5 l-5 6 h5" />
      <Squiggle x={20} y={20} />
    </>
  ),
  book: (
    <>
      {/* Open mushaf on a رحل (book stand) */}
      <path {...INK} strokeWidth={5} d="M54 108 L106 70 M106 108 L54 70" />
      <path {...SHADOW} d="M80 72 q-18 -12 -40 -5 v-36 q22 -7 40 5 q18 -12 40 -5 v36 q-22 -7 -40 5z" />
      <path {...PAPER} d="M80 72 q-18 -12 -40 -5 v-36 q22 -7 40 5 q18 -12 40 -5 v36 q-22 -7 -40 5z" />
      <path {...INK} d="M80 36 v36" />
      <path {...INK} strokeWidth={2.5} strokeDasharray="5 5" d="M48 42 q12 -3 24 2 M48 52 q12 -3 24 2 M88 44 q12 -5 24 -2 M88 54 q12 -5 24 -2" />
      <g {...INK} strokeWidth={3}><path d="M80 18 v-8" /><path d="M64 22 l-4 -6" /><path d="M96 22 l4 -6" /></g>
    </>
  ),
  award: (
    <>
      <path {...INK} d="M66 78 l-8 30 l10 -6 l6 9 l6 -30 M94 78 l8 30 l-10 -6 l-6 9 l-6 -30" />
      <path {...SHADOW} d="M80 16 l11 22 l24 3 l-18 17 l5 24 l-22 -12 l-22 12 l5 -24 l-18 -17 l24 -3z" />
      <path {...PAPER} d="M80 16 l11 22 l24 3 l-18 17 l5 24 l-22 -12 l-22 12 l5 -24 l-18 -17 l24 -3z" />
      <circle cx="80" cy="50" r="7" fill="currentColor" />
      <Sparks x={126} y={22} />
      <Sparks x={34} y={22} flip />
    </>
  ),
  mic: (
    <>
      <rect x="66" y="16" width="28" height="50" rx="14" {...SHADOW} />
      <rect x="66" y="16" width="28" height="50" rx="14" {...PAPER} />
      <path {...INK} strokeWidth={3} d="M72 32 h16 M72 42 h16 M72 52 h16" />
      <path {...INK} d="M54 50 v4 a26 26 0 0 0 52 0 v-4 M80 80 v16 M64 98 h32" />
      <path {...INK} strokeWidth={3} strokeDasharray="4 6" d="M40 30 q-10 18 0 36 M120 30 q10 18 0 36" />
      <path {...INK} strokeWidth={3} d="M28 24 q-14 26 0 52 M132 24 q14 26 0 52" opacity={0.5} />
    </>
  ),
  mosque: (
    <>
      <path {...SHADOW} d="M46 62 h68 v40 h-68z M54 62 q0 -30 26 -38 q26 8 26 38z" />
      <path {...PAPER} d="M54 62 q0 -30 26 -38 q26 8 26 38z" />
      <rect x="46" y="62" width="68" height="40" {...PAPER} />
      <path d="M72 102 v-16 a8 8 0 0 1 16 0 v16z" fill="currentColor" />
      <path {...INK} d="M80 24 v-8" />
      <path d="M84 8 a6 6 0 1 0 0 10 a5 5 0 1 1 0 -10z" className="fill-gold-400" />
      <rect x="120" y="44" width="12" height="58" {...PAPER} />
      <path {...PAPER} d="M120 44 l6 -16 l6 16z" />
      <Squiggle x={22} y={86} />
      <Sparks x={34} y={30} flip />
    </>
  ),
  box: (
    <>
      <path {...SHADOW} d="M44 58 h72 v42 h-72z" />
      <path {...PAPER} d="M44 58 h72 v42 h-72z" />
      <path {...PAPER} d="M44 58 l-14 -18 h40 l10 18z" />
      <path {...PAPER} d="M116 58 l14 -18 h-40 l-10 18z" />
      <path {...INK} strokeWidth={3} strokeDasharray="6 6" d="M62 80 h36" />
      <Sparks x={124} y={22} />
      <Squiggle x={20} y={22} />
    </>
  ),
};

/** Map an empty state's Tabler icon to the closest doodle. */
export function doodleFor(icon = ""): NdDoodleName {
  const rules: [RegExp, NdDoodleName][] = [
    [/search|question/, "search"],
    [/mosque/, "mosque"],
    [/user|school/, "people"],
    [/calendar|history/, "calendar"],
    [/clipboard|list|checklist|table|report|circle-check/, "clipboard"],
    [/chart/, "chart"],
    [/message/, "message"],
    [/notebook|book|route|target/, "book"],
    [/award|star|trophy|medal/, "award"],
    [/microphone|player-record/, "mic"],
  ];
  return rules.find(([re]) => re.test(icon))?.[1] ?? "box";
}

export function NdDoodle({ name, className }: { name: NdDoodleName; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden className={cn("h-24 w-auto overflow-visible text-brand dark:text-gold-200", className)}>
      {ART[name]}
    </svg>
  );
}
