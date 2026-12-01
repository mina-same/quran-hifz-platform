import { type Track } from "../../../api/tracks";
import { useQuranPlans, useUpdateQuranPlan, type QuranPlan } from "../../../api/quran-plans";
import { NdLoader } from "@/redesign/components";

/* ─── inline panel (no popup): pick an already-existing plan (of this teacher's) to link to a track ─── */
export function LinkPlanPanel({
  track,
  teacherId,
  onLinked,
  onCreateNew,
}: {
  track: Track;
  teacherId?: string;
  onLinked: () => void;
  onCreateNew: () => void;
}) {
  const { data: myPlans = [], isLoading } = useQuranPlans({ teacher: teacherId });
  const updatePlan = useUpdateQuranPlan();

  const linkable = myPlans.filter(
    (p) => p.track !== track._id && (typeof p.track !== "object" || p.track?._id !== track._id),
  );

  function link(plan: QuranPlan) {
    updatePlan.mutate(
      { id: plan._id, targetType: "track", track: track._id },
      { onSuccess: onLinked },
    );
  }

  return (
    <div
      style={{
        border: "1px solid var(--border)",
        borderRadius: 12,
        padding: "14px 16px",
        marginTop: 12,
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)", marginBottom: 10 }}>
        <i className="ti ti-link" style={{ marginLeft: 4 }} />
        ربط خطة موجودة بـ"{track.title}"
      </div>

      {isLoading && <NdLoader size={28} className="py-2" />}

      {!isLoading && linkable.length === 0 && (
        <p style={{ margin: "0 0 12px", fontSize: 12, color: "var(--text3)" }}>
          لا توجد خطط أخرى يمكن ربطها بهذا المسار.
        </p>
      )}

      {!isLoading && linkable.length > 0 && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            marginBottom: 14,
            maxHeight: 320,
            overflowY: "auto",
          }}
        >
          {linkable.map((p) => (
            <div
              key={p._id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                border: "1px solid var(--border)",
                borderRadius: 10,
                padding: "10px 12px",
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>{p.name}</div>
                <div style={{ fontSize: 11, color: "var(--text3)" }}>{p.type}</div>
              </div>
              <button
                className="topbar-btn btn-primary"
                style={{ fontSize: 11, padding: "5px 12px" }}
                disabled={updatePlan.isPending}
                onClick={() => link(p)}
              >
                {updatePlan.isPending ? "جارٍ الربط..." : "ربط"}
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        className="topbar-btn btn-ghost"
        style={{ width: "100%", justifyContent: "center", fontSize: 12 }}
        onClick={onCreateNew}
      >
        <i className="ti ti-plus" /> إنشاء خطة جديدة بدلاً من ذلك
      </button>
    </div>
  );
}
