import { useState } from "react";
import { cn } from "@/lib/utils";
import { useTopbar } from "../../context/useTopbar";
import { ScopeTabs } from "../../components/common/ScopeTabs";
import { Alert } from "../../components/common/Alert";
import { SkeletonList } from "../../components/common/Skeleton";
import {
  useMyRanking,
  PERIOD_LABEL,
  type MyRankRow,
  type MyRanking,
  type RankPeriod,
} from "../../api/rankings";
import { toAr } from "../../../lib/format";

const MEDALS = ["🥇", "🥈", "🥉"];

/** 2.5 → «٢٫٥». */
function num(n: number): string {
  return toAr(Number.isInteger(n) ? n : Number(n.toFixed(1))).replace(".", "٫");
}

/** «نقطة / نقطتان / نقاط / نقطة» — Arabic counted-noun agreement for points. */
function pointsWord(n: number): string {
  if (!Number.isInteger(n)) return "نقطة";
  if (n === 2) return "نقطتان";
  return n >= 3 && n <= 10 ? "نقاط" : "نقطة";
}

/** A short, encouraging line for where the student stands in their halqa. */
function cheer(r: MyRanking): string {
  const { rankInTrack, points } = r.me;
  if (points === 0) return "ابدأ رحلتك اليوم — كل يوم تحضر فيه وتُقيَّم يضيف إلى نقاطك 🌱";
  if (rankInTrack === 1) return "ما شاء الله! أنت في صدارة حلقتك — حافظ على مكانك 🏆";
  if (rankInTrack <= 3) return "أنت من الثلاثة الأوائل في حلقتك — خطوة واحدة نحو الصدارة 🌟";
  const above = r.track.filter((x) => x.points > points);
  const next = above.length ? Math.min(...above.map((x) => x.points)) : null;
  if (next !== null)
    return `تحتاج ${num(next - points)} ${pointsWord(next - points)} لتتقدّم مركزاً في حلقتك — أنت قادر بإذن الله 💪`;
  return "واصل التقدّم، فالمنافسة في الخير محمودة 💪";
}

function RankList({
  title,
  icon,
  rows,
  mine,
}: {
  title: string;
  icon: string;
  rows: MyRankRow[];
  mine: { rank: number; points: number; inList: boolean };
}) {
  return (
    <section className="rounded-2xl border border-border bg-card">
      <h3 className="flex items-center gap-2.5 border-b border-border px-5 py-4 text-base font-extrabold">
        <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand"><i className={`ti ${icon}`} aria-hidden /></span>
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">لا توجد نقاط مسجّلة في هذه الفترة بعد</p>
      ) : (
        <ol className="flex flex-col gap-1 p-3">
          {rows.map((r, i) => (
            <li
              key={`${r.name}-${i}`}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5",
                r.me ? "bg-secondary ring-1 ring-gold-400/60" : "hover:bg-surface-2",
              )}
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold tabular-nums",
                  r.rank === 1 ? "bg-gradient-to-br from-gold-300 to-gold-500 text-burgundy-950" : r.rank <= 3 ? "bg-secondary text-gold-ink" : "bg-surface-2 text-muted-foreground",
                )}
              >
                {r.rank <= 3 ? MEDALS[r.rank - 1] : num(r.rank)}
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm font-bold">
                  {r.name}
                  {r.me && <em className="not-italic text-gold-ink"> (أنت)</em>}
                </b>
                <small className="block truncate text-xs text-muted-foreground">{r.trackTitle}</small>
              </span>
              <span className="text-sm font-extrabold whitespace-nowrap text-brand tabular-nums">
                {num(r.points)}
                <small className="font-normal text-muted-foreground"> {pointsWord(r.points)}</small>
              </span>
            </li>
          ))}
          {!mine.inList && (
            <li className="mt-2 flex items-center gap-3 rounded-xl border-t border-dashed border-input bg-secondary px-3 py-2.5 ring-1 ring-gold-400/60">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-extrabold tabular-nums">{num(mine.rank)}</span>
              <span className="flex-1"><b className="text-sm font-bold">أنت</b></span>
              <span className="text-sm font-extrabold text-brand tabular-nums">
                {num(mine.points)}
                <small className="font-normal text-muted-foreground"> {pointsWord(mine.points)}</small>
              </span>
            </li>
          )}
        </ol>
      )}
    </section>
  );
}

/**
 * «لوحة الشرف» for students: their points (sum of daily grades) and rank in
 * their halqa and in their whole section (boys or girls), to encourage them.
 */
export function StudentLeaderboard() {
  const [period, setPeriod] = useState<RankPeriod>("month");
  const { data, isLoading, isError, error } = useMyRanking(period);
  useTopbar("ti-trophy", "لوحة الشرف");

  return (
    <div className="flex flex-col gap-5">
      <ScopeTabs
        value={period}
        onChange={(v) => setPeriod(v as RankPeriod)}
        options={(["week", "month", "all"] as const).map((p) => ({
          value: p,
          label: PERIOD_LABEL[p],
        }))}
      />

      {isError && <Alert tone="danger">{(error as Error).message}</Alert>}

      {isLoading || !data ? (
        !isError && (
          <>
            <div className="relative flex flex-col items-center overflow-hidden rounded-3xl bg-deep px-5 py-7 text-center text-gold-50 sm:px-8 gap-3" aria-label="جارٍ التحميل">
              <span className="skl" style={{ width: 120, height: 48 }} />
              <span className="skl" style={{ width: 220, height: 14 }} />
              <div className="mt-5 grid w-full max-w-md grid-cols-2 gap-3 [&>div]:rounded-2xl [&>div]:bg-white/[0.07] [&>div]:p-4 [&_b]:block [&_b]:text-2xl [&_b]:font-extrabold [&_b]:tabular-nums [&_small]:text-sm [&_small]:font-bold [&_small]:text-gold-300 [&>div>span]:text-xs [&>div>span]:text-gold-50/70 [&>.skl]:h-16">
                <span className="skl" style={{ height: 64 }} />
                <span className="skl" style={{ height: 64 }} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-2xl border border-border bg-card p-5">
                <SkeletonList rows={6} />
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <SkeletonList rows={6} />
              </div>
            </div>
          </>
        )
      ) : (
        <>
          <div className="relative flex flex-col items-center overflow-hidden rounded-3xl bg-deep px-5 py-7 text-center text-gold-50 sm:px-8">
            <div className="flex flex-col items-center gap-1 [&>b]:text-5xl [&>b]:font-extrabold [&>b]:tabular-nums [&>span]:text-sm [&>span]:text-gold-300">
              <b>{num(data.me.points)}</b>
              <span>
                {pointsWord(data.me.points)} · {PERIOD_LABEL[period]}
              </span>
            </div>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-gold-50/85">{cheer(data)}</p>
            <div className="mt-5 grid w-full max-w-md grid-cols-2 gap-3 [&>div]:rounded-2xl [&>div]:bg-white/[0.07] [&>div]:p-4 [&_b]:block [&_b]:text-2xl [&_b]:font-extrabold [&_b]:tabular-nums [&_small]:text-sm [&_small]:font-bold [&_small]:text-gold-300 [&>div>span]:text-xs [&>div>span]:text-gold-50/70 [&>.skl]:h-16">
              <div>
                <b>
                  {num(data.me.rankInTrack)}
                  <small> من {num(data.me.trackSize)}</small>
                </b>
                <span>ترتيبك في حلقتك</span>
              </div>
              <div>
                <b>
                  {num(data.me.rankInSection)}
                  <small> من {num(data.me.sectionSize)}</small>
                </b>
                <span>ترتيبك بين كل الحلقات</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <RankList
              title={`أوائل حلقتك — ${data.me.trackTitle}`}
              icon="ti-users"
              rows={data.track}
              mine={{
                rank: data.me.rankInTrack,
                points: data.me.points,
                inList: data.track.some((r) => r.me),
              }}
            />
            <RankList
              title="أوائل كل الحلقات"
              icon="ti-world"
              rows={data.section}
              mine={{
                rank: data.me.rankInSection,
                points: data.me.points,
                inList: data.section.some((r) => r.me),
              }}
            />
          </div>
          <p className="text-center text-xs leading-6 text-muted-foreground">
            <i className="ti ti-info-circle" /> النقاط = مجموع درجات تقييمك اليومي في الفترة؛ الحضور
            المنتظم والإتقان يرفعانها.
          </p>
        </>
      )}
    </div>
  );
}
