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
import { num, pointsWord } from "../../lib/points";

const MEDALS = ["🥇", "🥈", "🥉"];

/** Top three on steps: 2nd · 1st · 3rd (1st in the middle, tallest). */
function Podium({ rows }: { rows: MyRankRow[] }) {
  const [first, second, third] = rows;
  const steps = [
    { r: second, h: "h-20", ring: "ring-gold-200", tone: "bg-surface-2" },
    { r: first, h: "h-28", ring: "ring-gold-400", tone: "bg-secondary" },
    { r: third, h: "h-14", ring: "ring-gold-100", tone: "bg-surface-2" },
  ];
  return (
    <div className="grid grid-cols-3 items-end gap-2 px-3 pt-6 sm:gap-4 sm:px-6">
      {steps.map(({ r, h, ring, tone }) =>
        r ? (
          <div key={r.rank} className="flex min-w-0 flex-col items-center gap-2 text-center">
            {r.rank === 1 && <i className="ti ti-crown text-2xl text-gold-500" aria-hidden />}
            <span
              className={cn(
                "grid size-14 place-items-center rounded-full bg-card text-lg font-extrabold ring-4 sm:size-16",
                ring,
                r.me && "bg-primary text-primary-foreground",
              )}
            >
              {r.name.trim().charAt(0)}
            </span>
            <b className="w-full truncate text-xs font-extrabold sm:text-sm">
              {r.name.split(" ")[0]}
              {r.me && <em className="not-italic text-gold-ink"> (أنت)</em>}
            </b>
            <span className="text-xs font-bold text-brand tabular-nums">{num(r.points)}</span>
            <div
              className={cn(
                "grid w-full place-items-center rounded-t-2xl text-2xl",
                h,
                tone,
                r.me && "ring-2 ring-gold-400",
              )}
            >
              {MEDALS[r.rank - 1]}
            </div>
          </div>
        ) : (
          <div key={h} />
        ),
      )}
    </div>
  );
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
  podium = false,
}: {
  title: string;
  icon: string;
  rows: MyRankRow[];
  mine: { rank: number; points: number; inList: boolean };
  podium?: boolean;
}) {
  const withPodium = podium && rows.length >= 3 && rows[0].rank === 1;
  const listed = withPodium ? rows.filter((r) => r.rank > 3) : rows;
  return (
    <section className="rounded-2xl border border-border bg-card">
      <h3 className="flex items-center gap-2.5 border-b border-border px-5 py-4 text-base font-extrabold">
        <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand">
          <i className={`ti ${icon}`} aria-hidden />
        </span>
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">
          لا توجد نقاط مسجّلة في هذه الفترة بعد
        </p>
      ) : (
        <>
          {withPodium && <Podium rows={rows.slice(0, 3)} />}
          <ol className="flex flex-col gap-1 p-3">
            {listed.map((r, i) => (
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
                    r.rank === 1
                      ? "bg-gradient-to-br from-gold-300 to-gold-500 text-burgundy-950"
                      : r.rank <= 3
                        ? "bg-secondary text-gold-ink"
                        : "bg-surface-2 text-muted-foreground",
                  )}
                >
                  {r.rank <= 3 ? MEDALS[r.rank - 1] : num(r.rank)}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm font-bold">
                    {r.name}
                    {r.me && <em className="not-italic text-gold-ink"> (أنت)</em>}
                  </b>
                  <small className="block truncate text-xs text-muted-foreground">
                    {r.trackTitle}
                  </small>
                </span>
                <span className="text-sm font-extrabold whitespace-nowrap text-brand tabular-nums">
                  {num(r.points)}
                  <small className="font-normal text-muted-foreground">
                    {" "}
                    {pointsWord(r.points)}
                  </small>
                </span>
              </li>
            ))}
            {!mine.inList && (
              <li className="mt-2 flex items-center gap-3 rounded-xl border-t border-dashed border-input bg-secondary px-3 py-2.5 ring-1 ring-gold-400/60">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-extrabold tabular-nums">
                  {num(mine.rank)}
                </span>
                <span className="flex-1">
                  <b className="text-sm font-bold">أنت</b>
                </span>
                <span className="text-sm font-extrabold text-brand tabular-nums">
                  {num(mine.points)}
                  <small className="font-normal text-muted-foreground">
                    {" "}
                    {pointsWord(mine.points)}
                  </small>
                </span>
              </li>
            )}
          </ol>
        </>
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
            <div
              className="relative flex flex-col items-center overflow-hidden rounded-3xl bg-deep px-5 py-7 text-center text-gold-50 sm:px-8 gap-3"
              aria-label="جارٍ التحميل"
            >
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
          <section className="relative overflow-hidden rounded-3xl bg-deep p-6 text-gold-50 sm:p-8">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-gold-400/10 blur-3xl"
            />
            <div className="relative grid items-center gap-6 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center gap-1 text-center">
                <span className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-gold-200 to-gold-500 text-burgundy-950 shadow-[0_0_0_6px_rgb(255_255_255/0.06),0_10px_30px_-8px_rgb(220_182_106/0.6)] sm:size-28">
                  <span className="flex flex-col items-center leading-none">
                    <small className="text-xs font-bold">المركز</small>
                    <b className="text-4xl font-extrabold tabular-nums sm:text-5xl">
                      {num(data.me.rankInTrack)}
                    </b>
                  </span>
                </span>
                <span className="mt-1 text-sm text-gold-300">
                  في حلقتك من {num(data.me.trackSize)}
                </span>
              </div>
              <div className="flex flex-col gap-4">
                <p className="text-5xl font-extrabold tabular-nums">
                  {num(data.me.points)}
                  <span className="ms-2 text-lg font-bold text-gold-300">
                    {pointsWord(data.me.points)} · {PERIOD_LABEL[period]}
                  </span>
                </p>
                <p className="max-w-xl text-sm leading-7 text-gold-50/85">{cheer(data)}</p>
                <div className="flex flex-wrap gap-2 text-sm">
                  <span className="rounded-full bg-white/[0.08] px-3 py-1.5">
                    <span className="text-gold-50/65">ترتيبك بين كل الحلقات </span>
                    <b className="font-extrabold text-gold-200 tabular-nums">
                      {num(data.me.rankInSection)} من {num(data.me.sectionSize)}
                    </b>
                  </span>
                  <span className="rounded-full bg-white/[0.08] px-3 py-1.5">
                    <span className="text-gold-50/65">معدل درجتك </span>
                    <b className="font-extrabold text-gold-200 tabular-nums">
                      {num(data.me.avg10)} / ١٠
                    </b>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <RankList
              title={`أوائل حلقتك — ${data.me.trackTitle}`}
              icon="ti-users"
              podium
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
