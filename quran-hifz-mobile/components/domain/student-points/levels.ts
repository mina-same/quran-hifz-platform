/** Point levels (web StudentPoints thresholds). `max` is exclusive; the last level is open-ended. */
const LEVELS = [
  { label: 'مبتدئ', min: 0, max: 200 },
  { label: 'ناشط', min: 200, max: 450 },
  { label: 'متميز', min: 450, max: 700 },
  { label: 'نجم', min: 700, max: 1000 },
  { label: 'حافظ', min: 1000, max: Infinity },
];

export type Level = { label: string; range: string; pct: number; active: boolean };

/** Each level's fill for this many points, and the level the student is in now. */
export function levelsFor(points: number): { levels: Level[]; current: Level } {
  const levels = LEVELS.map((l) => {
    const active = points >= l.min && points < l.max;
    const pct = points >= l.max ? 100 : active && l.max !== Infinity ? Math.round(((points - l.min) / (l.max - l.min)) * 100) : active ? 100 : 0;
    return { label: l.label, range: l.max === Infinity ? `${l.min}+` : `${l.min}–${l.max}`, pct, active };
  });
  return { levels, current: levels.find((l) => l.active)! };
}
