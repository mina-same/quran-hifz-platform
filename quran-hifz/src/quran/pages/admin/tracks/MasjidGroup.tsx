import type { Track } from "../../../api/tracks";
import { GRID, ONLINE_GROUP } from "./helpers";
import { GroupHeader } from "./GroupHeader";
import { TrackCard } from "./TrackCard";

export function MasjidGroup({
  groupKey: key,
  rows,
  groupTotals,
  openDetail,
  setSelectedId,
}: {
  groupKey: string;
  rows: Track[];
  groupTotals: Map<string, number>;
  openDetail: (track: Track) => void;
  setSelectedId: (id: string | null) => void;
}) {
  return (
    <section key={key} className="min-w-0">
      <GroupHeader
        online={key === ONLINE_GROUP}
        label={key === ONLINE_GROUP ? "مسارات أونلاين" : key}
        count={groupTotals.get(key) ?? rows.length}
      />
      <div className={GRID}>
        {rows.map((t) => (
          <TrackCard
            key={t._id}
            t={t}
            onOpen={openDetail}
            onDetails={(x) => setSelectedId(x._id)}
          />
        ))}
      </div>
    </section>
  );
}
