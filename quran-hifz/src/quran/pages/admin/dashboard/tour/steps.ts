/** One stop of the «ما الجديد» walk, pointed at `[data-tour=target]`. */
export type TourStep = {
  target: string;
  icon: string;
  title: string;
  body: string;
  /** Hidden from supervisors (read-only). */
  adminOnly?: boolean;
  /** Sidebar item label: on phones the spotlight falls back to the menu button. */
  navItem?: string;
};

export function tourSteps(readOnly: boolean): TourStep[] {
  const steps: TourStep[] = [
    {
      target: "period",
      icon: "ti-calendar-search",
      title: "اختر الفترة التي تهمّك",
      body: "اليوم، أو آخر ٧ أيام، أو ٣٠ يوماً، أو تاريخ مخصص — وتتغير نسبة الحضور ورسوم المساجد معها.",
    },
    {
      target: "cards",
      icon: "ti-layout-cards",
      title: "أرقامك الأساسية في نظرة",
      body: "عدد الطلاب والحلقات النشطة والمعلمين، ونسبة الحضور في الفترة المختارة مقارنةً بما قبلها.",
    },
    {
      target: "tasks",
      icon: "ti-checklist",
      title: "مهام اليوم",
      body: "ما يحتاج تدخّلك الآن: حلقات لم ترسل تقريرها، وتعديلات بعد الإرسال، وواجبات تنتظر المراجعة.",
    },
    {
      target: "students",
      navItem: "إدارة الطلاب",
      icon: "ti-users",
      title: "الطلاب وملفاتهم",
      body: readOnly
        ? "اضغط على اسم أي طالب لفتح ملفه الكامل: الحفظ والحضور والتقييمات والواجبات و«سجل المسارات»."
        : "انقل الطالب لمسار آخر بدرجاته أو من جديد، وكل نقل يُحفظ في «سجل المسارات» داخل ملفه الكامل مع الحفظ والحضور والتقييمات.",
    },
    {
      target: "reports",
      navItem: "التقارير",
      icon: "ti-award",
      title: "تقرير الإنجاز على مقاسك",
      body: "اختر أكثر من مسجد أو حلقة، وحدد أقسام التقرير وأعمدة الجداول — والمعاينة وملف PDF يتبعان اختيارك.",
    },
    {
      target: "kpis",
      navItem: "مؤشرات الأداء",
      icon: "ti-target",
      title: "مؤشرات أدق",
      body: "مؤشر للغياب، ومؤشر للتعثر للمتابعة دون مستهدف، والتميّز يُحسب على الفترة التي تختارها.",
    },
    {
      target: "drafts",
      navItem: "المسودات",
      icon: "ti-trash",
      title: "المسودات: الحذف أصبح آمناً",
      body: "ما تحذفه ينتقل إلى هنا للاطلاع، ويُغلق دخول الحساب فوراً. ولا يُحذف المسجد إلا بعد حذف مساراته.",
      adminOnly: true,
    },
    {
      target: "whatsnew",
      icon: "ti-sparkles",
      title: "شاهد الجولة متى شئت",
      body: "زر «ما الجديد» هنا يعيد هذه الجولة في أي وقت.",
    },
  ];
  return steps.filter((s) => !(readOnly && s.adminOnly));
}
