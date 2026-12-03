import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { NdEmpty, NdProgress } from "@/redesign/components";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { SkeletonCard } from "../../components/common/Skeleton";
import { useEvaluations } from "../../api/evaluations";
import { useMyRanking } from "../../api/rankings";
import {
  LEVELS,
  achievements,
  attendanceStreaks,
  levelOf,
  num,
  pointsWord,
} from "../../lib/points";
import { toAr, AR_LOCALE } from "../../../lib/format";

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(AR_LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
}

/** «نقاطي ومستواي»: points from real evaluations, level journey, streak and badges. */
export function StudentPoints() {
  useTopbar("ti-star", "نقاطي ومستواي");
  const { user } = usePortal();
  const { data: all, isLoading } = useMyRanking("all");
  const { data: week } = useMyRanking("week");
  const { data: month } = useMyRanking("month");
  const { data: evaluations = [] } = useEvaluations(
    user?.profileId ? { student: user.profileId } : undefined,
  );

  const history = useMemo(
    () => [...evaluations].sort((a, b) => b.date.localeCompare(a.date)),
    [evaluations],
  );

  if (isLoading || !all) {
    return (
      <>
        <SkeletonCard lines={4} />
        <SkeletonCard lines={3} />
      </>
    );
  }

  const points = all.me.points;
  const lv = levelOf(points);
  const streak = attendanceStreaks(evaluations);
  const badges = achievements(evaluations, points);
  const earned = badges.filter((b) => b.progress >= b.goal).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Hero: level emblem + total + progress to the next level */}
      <section className="relative overflow-hidden rounded-3xl bg-deep p-6 text-gold-50 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-gold-400/10 blur-3xl"
        />
        <div className="relative grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
          <div className="flex items-center gap-4 md:flex-col md:gap-2">
            <span className="grid size-20 place-items-center rounded-full bg-gradient-to-br from-gold-200 to-gold-500 text-4xl text-burgundy-950 shadow-[0_0_0_6px_rgb(255_255_255/0.06),0_10px_30px_-8px_rgb(220_182_106/0.6)] sm:size-24 sm:text-5xl">
              <i className={`ti ${lv.current.icon}`} aria-hidden />
            </span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-extrabold text-gold-200">
              مستوى {lv.current.label}
            </span>
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm text-gold-50/70">مجموع نقاطك منذ البداية</p>
              <p className="mt-1 text-5xl font-extrabold tabular-nums sm:text-6xl">
                {num(points)}
                <span className="ms-2 text-xl font-bold text-gold-300">{pointsWord(points)}</span>
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <NdProgress pct={lv.pct} variant="gold" className="h-2.5 bg-white/15" />
              <p className="text-sm text-gold-50/85">
                {lv.next ? (
                  <>
                    باقي <b className="font-extrabold text-gold-200">{num(lv.left)}</b>{" "}
                    {pointsWord(lv.left)} لتصل إلى مستوى{" "}
                    <b className="font-extrabold text-gold-200">{lv.next.label}</b>
                  </>
                ) : (
                  "ما شاء الله! بلغت أعلى مستوى — واصل الثبات 🏆"
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              {[
                { label: "آخر ٧ أيام", v: week?.me.points },
                { label: "هذا الشهر", v: month?.me.points },
              ].map((c) => (
                <span key={c.label} className="rounded-full bg-white/[0.08] px-3 py-1.5">
                  <span className="text-gold-50/65">{c.label} </span>
                  <b className="font-extrabold text-gold-200 tabular-nums">
                    +{c.v === undefined ? "…" : num(c.v)}
                  </b>
                </span>
              ))}
              <span className="rounded-full bg-white/[0.08] px-3 py-1.5">
                <span className="text-gold-50/65">ترتيبك في حلقتك </span>
                <b className="font-extrabold text-gold-200 tabular-nums">
                  {num(all.me.rankInTrack)} من {num(all.me.trackSize)}
                </b>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Level journey */}
      <Card icon="ti-route" title="رحلة المستويات">
        <ol className="grid grid-cols-5 gap-1 sm:gap-3">
          {LEVELS.map((l, i) => {
            const reached = i <= lv.index;
            const current = i === lv.index;
            return (
              <li key={l.key} className="relative flex flex-col items-center gap-2 text-center">
                {i > 0 && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute top-6 right-[calc(-50%+24px)] left-[calc(50%+24px)] h-1 rounded-full sm:top-7",
                      i <= lv.index ? "bg-gold-400" : "bg-surface-2",
                    )}
                  />
                )}
                <span
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "relative grid size-12 place-items-center rounded-full text-xl transition-transform sm:size-14 sm:text-2xl",
                    current &&
                      "scale-110 bg-gradient-to-br from-gold-200 to-gold-500 text-burgundy-950 ring-4 ring-gold-300/40",
                    reached && !current && "bg-primary text-primary-foreground",
                    !reached && "bg-surface-2 text-muted-foreground/60",
                  )}
                >
                  <i className={`ti ${reached ? l.icon : "ti-lock"}`} aria-hidden />
                </span>
                <span
                  className={cn(
                    "text-xs font-bold sm:text-sm",
                    current
                      ? "text-gold-ink"
                      : reached
                        ? "text-foreground"
                        : "text-muted-foreground",
                  )}
                >
                  {l.label}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {toAr(l.min)}+
                </span>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.6fr]">
        {/* Streak */}
        <Card icon="ti-flame" title="سلسلة حضورك">
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <span
              className={cn(
                "grid size-24 place-items-center rounded-full text-5xl",
                streak.current > 0
                  ? "bg-gradient-to-b from-gold-200 to-gold-400 text-burgundy-900"
                  : "bg-surface-2 text-muted-foreground",
              )}
            >
              <i className="ti ti-flame" aria-hidden />
            </span>
            <p className="text-4xl font-extrabold tabular-nums">
              {toAr(streak.current)}
              <span className="ms-1.5 text-base font-bold text-muted-foreground">حلقة متتالية</span>
            </p>
            <p className="max-w-xs text-sm leading-7 text-muted-foreground">
              {streak.current === 0
                ? "ابدأ سلسلتك من الحلقة القادمة بإذن الله 🌱"
                : streak.current >= streak.best
                  ? "هذه أطول سلسلة لك — لا تكسرها! 🔥"
                  : `أطول سلسلة لك ${toAr(streak.best)} حلقات — اقترب منها!`}
            </p>
            <div className="flex gap-1.5" aria-hidden>
              {Array.from({ length: 7 }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-2 w-6 rounded-full",
                    i < Math.min(streak.current, 7) ? "bg-gold-400" : "bg-surface-2",
                  )}
                />
              ))}
            </div>
          </div>
        </Card>

        {/* Badges */}
        <Card
          icon="ti-award"
          title="أوسمتي"
          headerExtra={
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-extrabold text-gold-ink tabular-nums">
              {toAr(earned)} / {toAr(badges.length)}
            </span>
          }
        >
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {badges.map((b) => {
              const got = b.progress >= b.goal;
              return (
                <li
                  key={b.key}
                  title={b.hint}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-2xl p-3 text-center transition-transform",
                    got ? "bg-secondary hover:-translate-y-0.5" : "bg-surface-2",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-12 place-items-center rounded-full text-2xl",
                      got
                        ? "bg-gradient-to-br from-gold-200 to-gold-500 text-burgundy-950 shadow-[0_6px_16px_-6px_rgb(220_182_106/0.8)]"
                        : "bg-card text-muted-foreground/50",
                    )}
                  >
                    <i className={`ti ${b.icon}`} aria-hidden />
                  </span>
                  <b className={cn("text-xs font-extrabold", !got && "text-muted-foreground")}>
                    {b.label}
                  </b>
                  <span className="text-[11px] leading-5 text-muted-foreground">{b.hint}</span>
                  {!got && (
                    <span className="flex w-full flex-col gap-1">
                      <NdProgress pct={(b.progress / b.goal) * 100} className="h-1" />
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {num(Math.min(b.progress, b.goal))} / {num(b.goal)}
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      {/* History */}
      <Card icon="ti-history" title="سجل النقاط">
        {history.length === 0 ? (
          <NdEmpty icon="ti-star">
            لا توجد نقاط بعد. تُضاف نقاطك مع كل حلقة تحضرها ويقيّمك فيها أستاذك.
          </NdEmpty>
        ) : (
          <ul className="-mx-2 flex max-h-[420px] flex-col overflow-y-auto">
            {history.map((e) => {
              const present = e.attendanceStatus === "حاضر";
              const full = present && e.total >= (e.totalMax ?? 10);
              return (
                <li
                  key={e._id}
                  className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2"
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-full",
                      full
                        ? "bg-secondary text-gold-ink"
                        : present
                          ? "bg-success-soft text-success"
                          : "bg-surface-2 text-muted-foreground",
                    )}
                  >
                    <i
                      className={`ti ${full ? "ti-star-filled" : present ? "ti-check" : "ti-calendar-x"}`}
                      aria-hidden
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-sm font-bold">
                      {full
                        ? "درجة كاملة — أحسنت!"
                        : present
                          ? "حضرت الحلقة وقُيّمت"
                          : e.attendanceStatus === "غائب"
                            ? "غياب"
                            : "غياب بعذر"}
                    </b>
                    <small className="block truncate text-xs text-muted-foreground">
                      {shortDate(e.date)}
                      {e.note ? ` · ${e.note}` : ""}
                    </small>
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-sm font-extrabold tabular-nums",
                      full
                        ? "bg-secondary text-gold-ink"
                        : e.total > 0
                          ? "bg-success-soft text-success"
                          : "bg-surface-2 text-muted-foreground",
                    )}
                  >
                    +{num(e.total)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <p className="text-center text-xs leading-6 text-muted-foreground">
        <i className="ti ti-info-circle" /> نقاطك = مجموع درجات تقييمك في كل حلقة؛ الحضور المنتظم
        والإتقان يرفعانها.
      </p>
    </div>
  );
}
