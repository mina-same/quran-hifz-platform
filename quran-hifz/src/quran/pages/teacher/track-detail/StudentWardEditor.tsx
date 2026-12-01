import { Badge } from "../../../components/common/Badge";
import { type ScheduleEntry, type PlanType } from "../../../api/quran-plans";
import { OpenWardPicker } from "../../../components/common/OpenWardPicker";
import { dayFinishPoint, dayDeltaAyahs } from "../../../lib/quranRange";
import { toAr } from "../../../../lib/format";
import { surahName } from "./helpers";
import { CompactSurahAyah } from "./CompactSurahAyah";
import { type TrackDetailData } from "./useTrackDetailData";

/* ─── session: open-ward / completion pickers for the selected student (presentational) ─── */
export function StudentWardEditor({
  d,
  id,
  isAbsent,
  controlsLocked,
  hasIndividualPlan,
  assignments,
}: {
  d: TrackDetailData;
  id: string;
  isAbsent: boolean;
  controlsLocked: boolean;
  hasIndividualPlan: boolean;
  assignments: (ScheduleEntry & { type: PlanType })[];
}) {
  const {
    openPlan,
    setOpenWardEdits,
    setWardDirEdits,
    reversedForStudent,
    completedPointFor,
    setCompletedPoint,
    clampReached,
    reachedBounds,
    openTypes,
    openWardFor,
    wardDirectionFor,
    suggestedFromFor,
  } = d;
  return (
    <>
      {openPlan &&
        !isAbsent &&
        hasIndividualPlan &&
        openTypes.map((t) => (
          <OpenWardPicker
            key={t}
            type={t}
            showType={openTypes.length > 1}
            value={openWardFor(id, t)}
            suggestedFrom={suggestedFromFor(id, t)}
            disabled={controlsLocked}
            SurahAyah={CompactSurahAyah}
            onChange={(v) => setOpenWardEdits((prev) => ({ ...prev, [`${id}::${t}`]: v }))}
            direction={wardDirectionFor(id, t, true) ?? "forward"}
            onDirectionChange={(d) => setWardDirEdits((prev) => ({ ...prev, [`${id}::${t}`]: d }))}
          />
        ))}

      {!openPlan &&
        !isAbsent &&
        assignments.map((assignment) => {
          // "وصل إلى" and the leftover are both measured in the plan's
          // own direction: a reverse day is worked from its high end
          // down, so it's complete once the student reaches its low end.
          const reversedHere = reversedForStudent(id, assignment.type);
          const actualPoint = completedPointFor(id, assignment);
          const delta = dayDeltaAyahs(assignment, reversedHere, actualPoint);
          const isFull = delta === 0;
          return (
            <div
              key={assignment.type}
              style={{
                border: "1px dashed var(--border)",
                borderRadius: 10,
                padding: "10px 12px",
                marginBottom: 10,
              }}
            >
              <label
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--text2)",
                  display: "block",
                  marginBottom: 6,
                }}
              >
                <i className="ti ti-bookmark" style={{ marginLeft: 4, color: "var(--green)" }} />{" "}
                الورد الفعلي — السورة والآية التي وصل إليها الطالب
                {assignments.length > 1 && (
                  <span style={{ marginRight: 6 }}>
                    <Badge tone={assignment.type === "حفظ" ? "green" : "gold"}>
                      {assignment.type}
                    </Badge>
                  </span>
                )}
              </label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <CompactSurahAyah
                  value={actualPoint}
                  disabled={controlsLocked}
                  bounds={reachedBounds(assignment, id)}
                  onChange={(v) =>
                    setCompletedPoint(id, assignment.type, clampReached(v, assignment, id))
                  }
                />
                <span style={{ fontSize: 11, color: "var(--text3)" }}>
                  {reversedHere ? (
                    <>
                      من {surahName(assignment.surahEnd)} : {toAr(assignment.ayahEnd)} إلى{" "}
                      {surahName(assignment.surahStart)} : {toAr(assignment.ayahStart)}
                    </>
                  ) : (
                    <>
                      من {surahName(assignment.surahStart)} : {toAr(assignment.ayahStart)} إلى{" "}
                      {surahName(assignment.surahEnd)} : {toAr(assignment.ayahEnd)}
                    </>
                  )}
                </span>
                {!isFull && !controlsLocked && (
                  <button
                    type="button"
                    className="topbar-btn btn-ghost"
                    style={{ fontSize: 11, padding: "4px 10px" }}
                    onClick={() =>
                      setCompletedPoint(
                        id,
                        assignment.type,
                        dayFinishPoint(assignment, reversedHere),
                      )
                    }
                  >
                    الورد كامل
                  </button>
                )}
              </div>
              <div
                style={{
                  fontSize: 11,
                  marginTop: 6,
                  color: isFull || delta > 0 ? "var(--green)" : "#b45309",
                }}
              >
                {isFull ? (
                  <>
                    <i className="ti ti-check" style={{ marginLeft: 3 }} />
                    سيُسجَّل كمكتمل
                  </>
                ) : delta > 0 ? (
                  <>
                    <i className="ti ti-arrow-down" style={{ marginLeft: 3 }} />
                    سمّع {toAr(delta)} آية إضافية — سيتم خصمها من باقي أيام خطته
                  </>
                ) : (
                  <>
                    <i className="ti ti-arrow-forward-up" style={{ marginLeft: 3 }} />
                    سيتم تعويض {toAr(-delta)} آية في باقي أيام خطته
                  </>
                )}
              </div>
            </div>
          );
        })}
    </>
  );
}
