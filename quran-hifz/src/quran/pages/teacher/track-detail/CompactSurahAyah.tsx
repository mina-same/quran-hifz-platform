import { type RangePoint } from "../../../api/quran-plans";
import { SURAHS } from "../../../data/surahs";
import { toFlatIndex } from "../../../lib/quranRange";
import { NdCombobox } from "@/redesign/components";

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
      <div style={{ flex: "1 1 auto", minWidth: 90 }}>
        <NdCombobox
          aria-label="السورة"
          className="px-2 text-xs"
          value={String(value.surahNumber)}
          disabled={disabled}
          onChange={(v) => setSurah(Number(v))}
          options={surahs.map((s) => ({ value: String(s.number), label: `${s.number}. ${s.name}` }))}
        />
      </div>
      <div style={{ width: 72, flexShrink: 0 }}>
        <NdCombobox
          aria-label="الآية"
          className="px-2 text-xs"
          value={String(value.ayah)}
          disabled={disabled}
          onChange={(v) => setAyah(Number(v))}
          options={ayahs.map((n) => ({ value: String(n), label: String(n) }))}
        />
      </div>
    </div>
  );
}
