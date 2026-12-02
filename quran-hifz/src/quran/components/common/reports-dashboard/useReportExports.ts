import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { toAr } from "../../../../lib/format";
import { downloadCsv } from "../../../../lib/csv";
import type { Student } from "../../../api/students";
import type { EvaluationRecord } from "../../../api/evaluations";
import { legacyScoresOf } from "../../../lib/evaluationRubric";
import { useRankings, type RankPeriod } from "../../../api/rankings";
import { downloadPagesPdf } from "../../../lib/pdfPages";
import { trackNameOf, studentNameOf } from "./helpers";

/** CSV exports + the «تقرير الإنجاز والتميّز» PDF state behind the topbar menu. */
export function useReportExports({
  evaluations,
  trackEvalStats,
  m,
  showAdmin,
}: {
  evaluations: EvaluationRecord[];
  trackEvalStats: {
    name: string;
    avgTotal: number;
    avgAttendance: number;
    avgHifz: number;
    avgTajweed: number;
    avgTalawah: number;
    count: number;
  }[];
  m: { atRisk: Student[] };
  showAdmin: boolean;
}) {
  /* ── exports ───────────────────────────────────────────────────────── */
  function exportEvaluations() {
    downloadCsv(
      "تقرير-التقييمات.csv",
      ["الطالب", "التاريخ", "حضور", "حفظ", "تجويد", "تلاوة", "المجموع"],
      evaluations.map((e) => [
        studentNameOf(e),
        e.date.slice(0, 10),
        legacyScoresOf(e).attendance,
        legacyScoresOf(e).hifz,
        legacyScoresOf(e).tajweed,
        legacyScoresOf(e).talawah,
        e.total,
      ]),
    );
  }
  function exportTrackEval() {
    downloadCsv(
      "تقرير-المسارات-تقييم.csv",
      [
        "المسار",
        "متوسط الحضور",
        "متوسط الحفظ",
        "متوسط التجويد",
        "متوسط التلاوة",
        "المتوسط الكلي (%)",
        "عدد الجلسات",
      ],
      trackEvalStats.map((h) => [
        h.name,
        `${h.avgAttendance}%`,
        `${h.avgHifz}%`,
        `${h.avgTajweed}%`,
        `${h.avgTalawah}%`,
        h.avgTotal,
        h.count,
      ]),
    );
  }
  function exportAtRisk() {
    downloadCsv(
      "تقرير-الطلاب-ذوي-المتابعة.csv",
      ["الطالب", "المسار", "نسبة الحضور", "نسبة الإنجاز"],
      m.atRisk.map((s) => [s.name, trackNameOf(s), `${s.attendancePct}%`, `${s.progressPct}%`]),
    );
  }

  const [exportOpen, setExportOpen] = useState(false);

  // «تقرير الإنجاز والتميّز» PDF (admin / supervisor): rankings are fetched only
  // once the menu is opened; the pages render off-screen, then get captured.
  const [pdfPeriod, setPdfPeriod] = useState<RankPeriod>("month");
  const [pdfTarget, setPdfTarget] = useState<"male" | "female" | "both" | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);
  const rankingsQuery = useRankings(pdfPeriod, showAdmin && (exportOpen || !!pdfTarget));
  const rankings = rankingsQuery.data;
  const pdfSections = rankings
    ? (["male", "female"] as const).filter(
        (g) => rankings.sections[g] && (pdfTarget === "both" || pdfTarget === g),
      )
    : [];
  useEffect(() => {
    if (!pdfTarget || !rankings || !pdfRef.current) return;
    let cancelled = false;
    const toastId = toast.loading("جارٍ تجهيز التقرير… ٠٪");
    (async () => {
      try {
        await document.fonts.ready;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const pages = Array.from(pdfRef.current?.querySelectorAll<HTMLElement>(".pr-page") ?? []);
        const label = pdfTarget === "both" ? "القسمان" : pdfTarget === "male" ? "البنين" : "البنات";
        await downloadPagesPdf(pages, `تقرير-الإنجاز-${label}-${rankings.to}`, (done) =>
          toast.loading(`جارٍ تجهيز التقرير… ${toAr(Math.round((done / pages.length) * 100))}٪`, {
            id: toastId,
          }),
        );
        if (!cancelled) toast.success("تم تنزيل التقرير", { id: toastId });
      } catch {
        if (!cancelled) toast.error("تعذّر إنشاء ملف PDF", { id: toastId });
      } finally {
        if (!cancelled) setPdfTarget(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfTarget, rankings]);

  const exportItems = [
    {
      label: "تقرير التقييمات",
      icon: "ti-star",
      fn: exportEvaluations,
      disabled: evaluations.length === 0,
    },
    {
      label: "مقارنة المسارات (تقييم)",
      icon: "ti-school",
      fn: exportTrackEval,
      disabled: trackEvalStats.length === 0,
    },
    {
      label: "تقرير ذوي المتابعة",
      icon: "ti-alert-triangle",
      fn: exportAtRisk,
      disabled: m.atRisk.length === 0,
    },
  ];

  return {
    exportOpen,
    setExportOpen,
    pdfPeriod,
    setPdfPeriod,
    pdfTarget,
    setPdfTarget,
    pdfRef,
    rankingsQuery,
    rankings,
    pdfSections,
    exportItems,
  };
}
