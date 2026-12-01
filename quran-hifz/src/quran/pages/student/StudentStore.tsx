import { useState } from "react";
import { toAr } from "../../../lib/format";
import { NdBentoTile, NdRewardCard } from "@/redesign/components";
import { useTopbar } from "../../context/useTopbar";
import { Alert } from "../../components/common/Alert";

const MY_POINTS = 740;

const ITEMS = [
  { id: 1, name: "كتاب تجويد مُصوَّر",     pts: 200, icon: "ti-book",      available: true },
  { id: 2, name: "مسبحة إلكترونية",        pts: 350, icon: "ti-circle",    available: true },
  { id: 3, name: "قلم تخطيط للمصحف",      pts: 150, icon: "ti-pencil",    available: true },
  { id: 4, name: "دروع تقدير من الإدارة", pts: 500, icon: "ti-award",     available: true },
  { id: 5, name: "اشتراك رحلة ترفيهية",   pts: 700, icon: "ti-map-pin",   available: MY_POINTS >= 700 },
  { id: 6, name: "شهادة تميز مُذهَّبة",    pts: 900, icon: "ti-certificate", available: MY_POINTS >= 900 },
];

export function StudentStore() {
  const [redeemed, setRedeemed] = useState<number | null>(null);

  useTopbar("ti-gift", "متجر المكافآت", <></>);

  function handleRedeem(id: number, pts: number) {
    if (pts > MY_POINTS) return;
    setRedeemed(id);
    setTimeout(() => setRedeemed(null), 4000);
  }

  return (
    <>
      <NdBentoTile feature label="رصيدك الحالي" icon="ti-star">
        <p className="text-4xl font-extrabold text-gold-50 tabular-nums">
          {toAr(MY_POINTS)} <span className="text-lg font-bold text-gold-300">نقطة</span>
        </p>
      </NdBentoTile>

      {redeemed !== null && (
        <Alert tone="success">
          تم الاستبدال بنجاح! سيتواصل معك الأستاذ لتسليم المكافأة ✓
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {ITEMS.map((item) => (
          <NdRewardCard
            key={item.id}
            title={item.name}
            cost={item.pts}
            balance={MY_POINTS}
            icon={item.icon}
            onRedeem={() => handleRedeem(item.id, item.pts)}
          />
        ))}
      </div>
    </>
  );
}
