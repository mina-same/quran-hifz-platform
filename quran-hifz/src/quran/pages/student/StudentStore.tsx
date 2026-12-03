import { NdRewardCard, Ti } from "@/redesign/components";
import { useTopbar } from "../../context/useTopbar";
import { SkeletonCard } from "../../components/common/Skeleton";
import { useMyRanking } from "../../api/rankings";
import { num, pointsWord } from "../../lib/points";

/** Rewards catalogue. Redemption is arranged with the teacher — there is no
 *  redeem endpoint, so the cards show progress toward each reward only. */
const ITEMS = [
  { id: 3, name: "قلم تخطيط للمصحف", pts: 150, icon: "ti-pencil" },
  { id: 1, name: "كتاب تجويد مُصوَّر", pts: 200, icon: "ti-book" },
  { id: 2, name: "مسبحة إلكترونية", pts: 350, icon: "ti-circle-dot" },
  { id: 4, name: "درع تقدير من الإدارة", pts: 500, icon: "ti-award" },
  { id: 5, name: "اشتراك رحلة ترفيهية", pts: 700, icon: "ti-bus" },
  { id: 6, name: "شهادة تميز مُذهَّبة", pts: 900, icon: "ti-certificate" },
];

export function StudentStore() {
  useTopbar("ti-gift", "متجر المكافآت");
  const { data, isLoading } = useMyRanking("all");

  if (isLoading || !data) return <SkeletonCard lines={4} />;

  const balance = data.me.points;
  const available = ITEMS.filter((i) => balance >= i.pts).length;
  const nextItem = ITEMS.find((i) => i.pts > balance);

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-3xl bg-deep p-6 text-gold-50 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-gold-400/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sm text-gold-50/70">رصيدك من النقاط</p>
            <p className="mt-1 text-5xl font-extrabold tabular-nums">
              {num(balance)}
              <span className="ms-2 text-xl font-bold text-gold-300">{pointsWord(balance)}</span>
            </p>
            <p className="mt-2 text-sm text-gold-50/85">
              {available > 0
                ? `رصيدك يكفي لـ ${num(available)} من المكافآت 🎁`
                : nextItem
                  ? `باقي ${num(nextItem.pts - balance)} نقطة لأول مكافأة: ${nextItem.name}`
                  : ""}
            </p>
          </div>
          <span className="grid size-20 place-items-center rounded-2xl bg-gradient-to-br from-gold-200 to-gold-500 text-4xl text-burgundy-950 sm:size-24 sm:text-5xl">
            <Ti name="ti-gift" />
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item) => (
          <NdRewardCard
            key={item.id}
            title={item.name}
            cost={item.pts}
            balance={balance}
            icon={item.icon}
          />
        ))}
      </div>

      <p className="text-center text-xs leading-6 text-muted-foreground">
        <Ti name="ti-info-circle" /> عندما يكفي رصيدك لمكافأة، أخبر أستاذك ليُسلّمها لك.
      </p>
    </div>
  );
}
