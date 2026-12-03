import { NdBadge, NdEmpty, NdJuzGrid, NdProgress, Ti, type NdTone } from "@/redesign/components";
import { Card } from "./Card";
import { useStudentJuz } from "../../lib/useStudentJuz";
import { surahName } from "../../lib/quranRange/schedule";
import { orientSlice } from "../../lib/quranRange";
import { isSlice, segmentReversed, type QuranPlan } from "../../api/quran-plans";
import { toAr, pct } from "../../../lib/format";

const PATH_GOAL: Record<string, number> = {
  "حفظ كامل": 30,
  "عشرون جزءاً": 20,
  "عشرة أجزاء": 10,
  "خمسة أجزاء": 5,
};
const TYPE_TONE: Record<string, NdTone> = { حفظ: "success", مراجعة: "info", ختمة: "gold" };

/** Today's ward of one plan as «سورة آية — سورة آية» lines. */
function todayLines(plan: QuranPlan): { type: string; text: string }[] {
  return (plan.todayAssignments ?? []).map((a) => ({
    type: a.type,
    text: isSlice(a)
      ? (() => {
          const o = orientSlice(a, segmentReversed(plan, a.type));
          return `${surahName(o.surahStart)} ${toAr(o.ayahStart)} — ${surahName(o.surahEnd)} ${toAr(o.ayahEnd)}`;
        })()
      : "ورد حر — يحدده أستاذك في الحلقة",
  }));
}

/** One student's memorisation journey: goal of their path + today's ward,
 *  each plan segment's range and progress, and the juz map. Shared by the
 *  student's «خطة حفظي» (`self`) and the parent's «مسيرة الحفظ». */
export function HifzJourney({
  studentId,
  trackId,
  path,
  self = false,
}: {
  studentId: string | undefined;
  trackId: string | undefined;
  path: string | undefined;
  self?: boolean;
}) {
  const juz = useStudentJuz(studentId, trackId);
  const goal = PATH_GOAL[path ?? ""] ?? 30;
  const done = juz.summary.done;
  const goalPct = Math.min(100, (done / goal) * 100);
  const activePlans = juz.plans.filter((p) => p.status === "نشطة");
  const today = activePlans.flatMap(todayLines);
  const juzRanges = Object.fromEntries(
    juz.rows.map((r) => [
      r.juz,
      {
        from: `${surahName(r.from.surahNumber)} ${toAr(r.from.ayah)}`,
        to: `${surahName(r.to.surahNumber)} ${toAr(r.to.ayah)}`,
      },
    ]),
  );

  return (
    <>
      {/* Hero: goal of the path + today's ward */}
      <section className="relative overflow-hidden rounded-3xl bg-deep p-6 text-gold-50 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-gold-400/10 blur-3xl"
        />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm text-gold-50/70">
              <Ti name="ti-target" /> {self ? "هدفي" : "الهدف"}: {path || "حفظ كامل"}
            </div>
            <p className="text-5xl font-extrabold tabular-nums">
              {toAr(done)}
              <span className="ms-2 text-xl font-bold text-gold-300">/ {toAr(goal)} جزءاً</span>
            </p>
            <NdProgress pct={goalPct} variant="gold" className="h-2.5 bg-white/15" />
            <p className="text-sm text-gold-50/85">
              {self ? "أنجزت" : "أنجز"} <b className="text-gold-200">{pct(goalPct)}</b> من{" "}
              {self ? "هدفك" : "هدفه"}
              {juz.summary.inProgress > 0 &&
                ` · ${self ? "تحفظ" : "يحفظ"} الآن في ${toAr(juz.summary.inProgress)} جزء`}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-bold text-gold-200">
              <Ti name="ti-calendar-star" /> وِرد اليوم
            </p>
            {today.length === 0 ? (
              <p className="text-sm text-gold-50/70">
                لا يوجد وِرد مطلوب اليوم — يوم راحة أو مراجعة ذاتية 🌙
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {today.map((t, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-2">
                    <NdBadge tone={TYPE_TONE[t.type] ?? "gold"} dot={false}>
                      {t.type}
                    </NdBadge>
                    <b className="text-base font-extrabold">{t.text}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Plans: each segment's range and progress */}
      <Card icon="ti-route" title="خطط الحفظ والمراجعة">
        {activePlans.length === 0 ? (
          <NdEmpty icon="ti-book">
            {self
              ? "لا توجد خطة نشطة بعد. تظهر هنا حين يضيف أستاذك خطة لك."
              : "لا توجد خطة نشطة بعد. تظهر هنا حين يضيف الأستاذ خطة له."}
          </NdEmpty>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activePlans.flatMap((plan) =>
              plan.segments.map((seg, i) => {
                const percent = seg.progress?.percent ?? 0;
                return (
                  <article
                    key={`${plan._id}-${i}`}
                    className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-2/50 p-4"
                  >
                    <header className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <NdBadge tone={TYPE_TONE[seg.type] ?? "gold"} dot={false}>
                          {seg.type}
                        </NdBadge>
                        <b className="text-sm font-extrabold">{plan.name}</b>
                      </span>
                      <span className="text-lg font-extrabold text-brand tabular-nums">
                        {pct(percent)}
                      </span>
                    </header>
                    {seg.rangeStart && seg.rangeEnd ? (
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
                        <span className="rounded-xl bg-card px-2 py-2">
                          <small className="block text-[11px] text-muted-foreground">من</small>
                          <b className="text-sm font-extrabold">
                            {surahName(seg.rangeStart.surahNumber)} {toAr(seg.rangeStart.ayah)}
                          </b>
                        </span>
                        <Ti name="ti-arrow-left" className="text-muted-foreground" />
                        <span className="rounded-xl bg-card px-2 py-2">
                          <small className="block text-[11px] text-muted-foreground">إلى</small>
                          <b className="text-sm font-extrabold">
                            {surahName(seg.rangeEnd.surahNumber)} {toAr(seg.rangeEnd.ayah)}
                          </b>
                        </span>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">ورد حر بلا نطاق محدد</p>
                    )}
                    <NdProgress pct={percent} className="h-2" />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      {seg.progress && (
                        <span className="tabular-nums">
                          {toAr(seg.progress.completed)} من {toAr(seg.progress.total)} حلقة
                        </span>
                      )}
                      {seg.days.length > 0 && (
                        <span className="flex items-center gap-1">
                          <Ti name="ti-calendar" /> {seg.days.join("، ")}
                        </span>
                      )}
                    </div>
                  </article>
                );
              }),
            )}
          </div>
        )}
      </Card>

      {/* Juz map */}
      <Card icon="ti-layout-grid" title="خريطة الأجزاء">
        <NdJuzGrid done={juz.done} current={juz.current} ranges={juzRanges} />
      </Card>
    </>
  );
}
