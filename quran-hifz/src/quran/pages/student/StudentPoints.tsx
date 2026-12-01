import { useTopbar } from "../../context/useTopbar";
import { AyahBar } from "../../components/common/AyahBar";
import { Card } from "../../components/common/Card";
import { StatsRow } from "../../components/common/StatsRow";
import { toAr } from "../../../lib/format";
import { cn } from "@/lib/utils";
import { NdProgress } from "@/redesign/components";

const MY_POINTS = 740;

const LEVELS: { label: string; range: string; pct: number; active: boolean }[] = [
  { label: "مبتدئ",    range: "0–200",   pct: 100, active: false },
  { label: "ناشط",     range: "200–450",  pct: 100, active: false },
  { label: "متميز",    range: "450–700",  pct: 100, active: false },
  { label: "نجم ⭐",   range: "700–1000", pct: 57,  active: true  },
  { label: "حافظ 🏆",  range: "1000+",    pct: 0,   active: false },
];

const HISTORY = [
  { date: "اليوم",    text: "واجب حفظ جديد — البقرة آيات ٢٤٠-٢٤٥",  pts: "+٨٠",  tone: "green" },
  { date: "أمس",     text: "واجب مراجعة بعيدة — سورة الكهف",          pts: "+٦٠",  tone: "green" },
  { date: "الاثنين", text: "حضور حلقة الفجر",                           pts: "+٢٠",  tone: "blue"  },
  { date: "الأحد",   text: "تقييم الأستاذ: ممتاز",                     pts: "+١٠٠", tone: "gold"  },
  { date: "السبت",   text: "واجب تحسين تلاوة",                          pts: "+٥٠",  tone: "green" },
  { date: "الخميس",  text: "حضور حلقة الفجر",                           pts: "+٢٠",  tone: "blue"  },
  { date: "الأربعاء",text: "واجب حفظ جديد",                             pts: "+٨٠",  tone: "green" },
];

export function StudentPoints() {
  useTopbar("ti-star", "نقاطي ومستواي");

  return (
    <>
      <AyahBar />
      <StatsRow
        items={[
          { num: toAr(MY_POINTS),  label: "إجمالي النقاط",       icon: "ti-star",      variant: "gold" },
          { num: "٣",               label: "أسابيع متتالية",       icon: "ti-trophy" },
          { num: "١٢",              label: "واجب مسلَّم",           icon: "ti-microphone", variant: "blue" },
          { num: "نجم",             label: "المستوى الحالي",        icon: "ti-award" },
        ]}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.6fr]">
        <Card icon="ti-chart-bar" title="المستويات">
          <ol className="flex flex-col gap-2">
            {LEVELS.map((lv) => (
              <li
                key={lv.label}
                aria-current={lv.active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5",
                  lv.active ? "bg-secondary ring-1 ring-gold-400/60" : "bg-surface-2",
                )}
              >
                <span className={cn("min-w-[68px] text-[13px]", lv.active ? "font-extrabold text-gold-ink" : "text-muted-foreground")}>{lv.label}</span>
                <NdProgress pct={lv.pct} variant={lv.active ? "gold" : "brand"} className="h-1.5 flex-1" />
                <span className="min-w-[64px] text-left text-xs text-muted-foreground tabular-nums">{lv.range}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card icon="ti-history" title="تاريخ النقاط">
          <ul className="-mx-2 flex flex-col">
            {HISTORY.map((h, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2">
                <span className="min-w-[56px] text-xs text-muted-foreground">{h.date}</span>
                <span className="flex-1 text-sm">{h.text}</span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-sm font-extrabold tabular-nums",
                    h.tone === "gold" ? "bg-secondary text-gold-ink" : h.tone === "blue" ? "bg-info-soft text-info" : "bg-success-soft text-success",
                  )}
                >
                  {h.pts}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
