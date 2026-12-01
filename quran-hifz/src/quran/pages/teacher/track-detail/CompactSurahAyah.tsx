import { type RangePoint } from "../../../api/quran-plans";
import { SURAHS } from "../../../data/surahs";
import { toFlatIndex } from "../../../lib/quranRange";
import { compactInputStyle } from "./helpers";

/** Compact surah+ayah picker for the schedule table's inline row edit — no
 * built-in label (the table column header already says "من"/"إلى"), just the
 * two selects side by side, sized to sit comfortably inside a table cell.
 *
 * `bounds`, when given (the "actual completion" usage below), restricts BOTH
 * selects to only the surahs/ayat that actually fall inside the day's
 * assigned slice. Without this, the surah select listed all 114 surahs but
 * any pick outside the assignment's own range was silently snapped back by
 * the caller's clamp — on a day whose whole slice sits inside a single surah
 * (the common case), every surah except that one appeared to do nothing when
 * picked, since the value bounced straight back on the next render. The raw
 * schedule row edit (rangeStart/rangeEnd, further below) has no such bound
 * and keeps offering the full list. */
export function CompactSurahAyah({
  value,
  onChange,
  disabled,
  bounds,
}: {
  value: RangePoint;
  onChange: (v: RangePoint) => void;
  disabled?: boolean;
  bounds?: { lo: RangePoint; hi: RangePoint };
}) {
  const surah = SURAHS.find((s) => s.number === value.surahNumber) ?? SURAHS[0];
  const loFlat = bounds ? toFlatIndex(bounds.lo) : undefined;
  const hiFlat = bounds ? toFlatIndex(bounds.hi) : undefined;
  function ayahsOf(s: typeof surah): number[] {
    const all = Array.from({ length: s.ayahCount }, (_, i) => i + 1);
    if (loFlat == null || hiFlat == null) return all;
    return all.filter((n) => {
      const f = toFlatIndex({ surahNumber: s.number, ayah: n });
      return f >= loFlat && f <= hiFlat;
    });
  }
  const surahs =
    loFlat == null || hiFlat == null ? SURAHS : SURAHS.filter((s) => ayahsOf(s).length > 0);
  const ayahs = ayahsOf(surah);
  function setSurah(surahNumber: number) {
    const s = SURAHS.find((x) => x.number === surahNumber) ?? SURAHS[0];
    const opts = ayahsOf(s);
    const ayah = opts.length
      ? opts.includes(value.ayah)
        ? value.ayah
        : opts[0]
      : Math.min(value.ayah, s.ayahCount);
    onChange({ surahNumber, ayah });
  }
  function setAyah(ayah: number) {
    onChange({ ...value, ayah: Math.max(1, Math.min(ayah || 1, surah.ayahCount)) });
  }
  return (
    <div style={{ display: "flex", gap: 5 }}>
      <select
        className="form-input"
        style={{ ...compactInputStyle, flex: "1 1 auto", minWidth: 90 }}
        value={value.surahNumber}
        disabled={disabled}
        onChange={(e) => setSurah(Number(e.target.value))}
      >
        {surahs.map((s) => (
          <option key={s.number} value={s.number}>
            {s.number}. {s.name}
          </option>
        ))}
      </select>
      <select
        className="form-input"
        style={{ ...compactInputStyle, width: 62, flexShrink: 0 }}
        value={value.ayah}
        disabled={disabled}
        onChange={(e) => setAyah(Number(e.target.value))}
      >
        {ayahs.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </div>
  );
}
