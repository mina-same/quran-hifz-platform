import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import { PORTALS } from "@/quran/config/portals";
import {
  NdAlert,
  NdAppShell,
  NdAyahBar,
  NdBadge,
  NdBentoGrid,
  NdBentoTile,
  NdButton,
  NdCard,
  NdCheckbox,
  NdDailyReportSheet,
  NdDaysPicker,
  NdDonut,
  NdEmpty,
  NdField,
  NdHonorBoard,
  NdInfoRow,
  NdInput,
  NdLeaderboard,
  NdLogo,
  NdModal,
  NdPagination,
  NdPersonCell,
  NdPortalScreen,
  NdProgress,
  NdScoreInput,
  NdSearch,
  NdSegmented,
  NdSelect,
  NdSidebar,
  NdSkeleton,
  NdStatsRow,
  NdSurahPoint,
  NdSwitch,
  NdTable,
  NdTextarea,
  NdTopbar,
  Ti,
  NdAreaTrend,
  NdLineCompare,
  NdBarRank,
  NdStackedStatus,
  NdSkillRadar,
  NdGoalRing,
  NdAttendanceCalendar,
  NdSparkStat,
  NdJuzGrid,
  NdIconInput,
  NdPasswordInput,
  NdPhoneInput,
  NdCombobox,
  NdMultiSelect,
  NdDatePicker,
  NdOtp,
  NdRadioCards,
  NdSlider,
  NdStepper,
  NdTextareaCounter,
  NdFileDrop,
  NdActionsMenu,
  NdUserMenu,
  NdFilterMenu,
  NdTimeline,
  NdStudentCard,
  NdNotifications,
  NdWeekSchedule,
  NdRewardCard,
  NdProgressSteps,
  NdFaq,
  NdBreadcrumb,
  type NdColumn,
  type NdReport,
} from "./components";

/* ── Sample data (illustrative only) ─────────────────────────── */
const STATS = [
  { num: toAr(248), label: "طالباً في الحلقات", icon: "ti-users", trend: { text: "+١٢", up: true } },
  { num: "٩٢٪", label: "نسبة الحضور هذا الأسبوع", icon: "ti-calendar-check", variant: "gold" as const },
  { num: toAr(37), label: "جزءاً حُفظ هذا الشهر", icon: "ti-book", variant: "info" as const },
  { num: toAr(6), label: "طلاب يحتاجون متابعة", icon: "ti-alert-triangle", variant: "red" as const },
];

const LEADERS = [
  { id: "1", name: "عبدالله الحميداني", subtitle: "حلقة عمر بن الخطاب", meter: 96, display: "٩٦" },
  { id: "2", name: "يوسف القحطاني", subtitle: "حلقة أبي بكر الصديق", meter: 91, display: "٩١" },
  { id: "3", name: "محمد العتيبي", subtitle: "حلقة عمر بن الخطاب", meter: 88, display: "٨٨" },
  { id: "4", name: "سلمان الدوسري", subtitle: "حلقة عثمان بن عفان", meter: 81, display: "٨١" },
  { id: "5", name: "فهد الشمري", subtitle: "حلقة علي بن أبي طالب", meter: 77, display: "٧٧" },
];

const WATCH = [
  { id: "w1", name: "خالد المطيري", subtitle: "حلقة عثمان بن عفان", meter: 34, display: "٣٤", reason: { tone: "red" as const, text: "غياب ٤ أيام" } },
  { id: "w2", name: "أنس الزهراني", subtitle: "حلقة أبي بكر الصديق", meter: 48, display: "٤٨", reason: { tone: "gold" as const, text: "تراجع في التسميع" } },
];

type StudentRow = { id: string; name: string; halqa: string; juz: number; attendance: number; status: "active" | "watch" | "paused" };
const STUDENTS: StudentRow[] = [
  { id: "s1", name: "عبدالله الحميداني", halqa: "عمر بن الخطاب", juz: 12, attendance: 98, status: "active" },
  { id: "s2", name: "يوسف القحطاني", halqa: "أبو بكر الصديق", juz: 9, attendance: 94, status: "active" },
  { id: "s3", name: "خالد المطيري", halqa: "عثمان بن عفان", juz: 4, attendance: 61, status: "watch" },
  { id: "s4", name: "ريان الغامدي", halqa: "علي بن أبي طالب", juz: 7, attendance: 88, status: "active" },
  { id: "s5", name: "تركي السبيعي", halqa: "عمر بن الخطاب", juz: 2, attendance: 0, status: "paused" },
];
const STATUS = {
  active: { tone: "success" as const, text: "منتظم" },
  watch: { tone: "warning" as const, text: "يحتاج متابعة" },
  paused: { tone: "neutral" as const, text: "موقوف" },
};

const REPORT: NdReport = {
  trackTitle: "عمر بن الخطاب",
  masjidName: "جامع العماير الكبير",
  hijri: "١٠ جمادى الآخرة ١٤٤٨ هـ",
  weekday: "الثلاثاء",
  gregorian: "١ ديسمبر ٢٠٢٦",
  presentCount: 18,
  totalCount: 21,
  teacherName: "الشيخ أحمد الشهري",
  struggling: [{ student: "a", name: "خالد المطيري", area: "سورة الملك ١–١٥", note: "يحتاج مراجعة" }],
  absent: [
    { student: "b", name: "تركي السبيعي" },
    { student: "c", name: "ماجد العنزي" },
  ],
  excused: [{ student: "d", name: "سعد الحربي", note: "موعد طبي" }],
  notes: "اختبار الجزء الثلاثين يوم الخميس بإذن الله.",
};

const WEEKS = ["الأسبوع ١", "الأسبوع ٢", "الأسبوع ٣", "الأسبوع ٤", "الأسبوع ٥", "الأسبوع ٦", "الأسبوع ٧", "الأسبوع ٨"];
const ATTEND_TREND = WEEKS.map((w, i) => ({ week: w.replace("الأسبوع ", "أ"), rate: [86, 88, 84, 90, 91, 89, 93, 92][i] }));
const SCORES = ["محرم", "صفر", "ربيع ١", "ربيع ٢", "جمادى ١", "جمادى ٢"].map((m, i) => ({
  month: m,
  omar: [78, 81, 84, 83, 87, 90][i],
  abubakr: [72, 75, 74, 79, 81, 84][i],
  othman: [65, 70, 73, 72, 76, 78][i],
}));
const PAGES = [
  { halqa: "عمر", pages: 142 },
  { halqa: "أبو بكر", pages: 118 },
  { halqa: "عثمان", pages: 96 },
  { halqa: "علي", pages: 88 },
  { halqa: "النور", pages: 64 },
];
const DAILY = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"].map((d, i) => ({ day: d, present: [18, 19, 17, 20, 18][i], late: [2, 1, 2, 0, 1][i], absent: [1, 1, 2, 1, 2][i] }));
const SKILLS = [
  { skill: "الحفظ", value: 92 },
  { skill: "التجويد", value: 78 },
  { skill: "مخارج الحروف", value: 70 },
  { skill: "التلاوة", value: 85 },
  { skill: "المراجعة", value: 66 },
];
/* 18 weeks of sample attendance ending on a fixed "today" (fixed so SSR and client match). */
const TODAY = "2026-12-01";
const ATTENDANCE_DAYS = (() => {
  const out: { date: string; present: number; total: number; off?: boolean }[] = [];
  const end = Date.UTC(2026, 11, 1);
  for (let i = 18 * 7; i >= 0; i--) {
    const d = new Date(end - i * 86400000);
    const wd = d.getUTCDay();
    if (wd === 5) continue; // Friday: no halqa
    const date = d.toISOString().slice(0, 10);
    const seed = (i * 37 + wd * 11) % 100;
    if (wd === 6 && i % 3 === 0) { out.push({ date, present: 0, total: 21, off: true }); continue; }
    if (i > 40 && i < 47) { out.push({ date, present: 0, total: 21, off: true }); continue; } // mid-term break
    const base = wd === 4 ? 15 : wd === 6 ? 16 : 18;
    out.push({ date, present: Math.min(21, base + (seed % 5) - (seed > 88 ? 4 : 0)), total: 21 });
  }
  return out;
})();
const HALQAS = [
  { value: "omar", label: "حلقة عمر بن الخطاب", hint: "٢١ طالباً" },
  { value: "abubakr", label: "حلقة أبي بكر الصديق", hint: "١٨ طالباً" },
  { value: "othman", label: "حلقة عثمان بن عفان", hint: "١٦ طالباً" },
  { value: "ali", label: "حلقة علي بن أبي طالب", hint: "١٤ طالباً" },
  { value: "noor", label: "حلقة النور (طالبات)", hint: "٢٢ طالبة" },
];
const TRACK_OPTS = [
  { value: "full", label: "حفظ كامل", desc: "ختم القرآن كاملاً، ٣٠ جزءاً", icon: "ti-star" },
  { value: "twenty", label: "عشرون جزءاً", desc: "من الجزء الأول حتى العشرين", icon: "ti-bookmark" },
  { value: "ten", label: "عشرة أجزاء", desc: "للساعين إلى حفظ عشرة أجزاء", icon: "ti-book" },
  { value: "five", label: "خمسة أجزاء", desc: "للمبتدئين وصغار السن", icon: "ti-seedling" },
];

/* ── Page chrome ─────────────────────────────────────────────── */
const SECTIONS = [
  { id: "brand", label: "الهوية" },
  { id: "portal", label: "اختيار البوابة" },
  { id: "shell", label: "هيكل الصفحة" },
  { id: "buttons", label: "الأزرار" },
  { id: "badges", label: "الشارات والتنبيهات" },
  { id: "cards", label: "البطاقات والأرقام" },
  { id: "ranking", label: "الترتيب ولوحة الشرف" },
  { id: "charts", label: "الرسوم البيانية" },
  { id: "inputs", label: "القوائم والحقول المتقدمة" },
  { id: "widgets", label: "مكوّنات التطبيق" },
  { id: "forms", label: "النماذج" },
  { id: "tables", label: "الجداول" },
  { id: "dialogs", label: "النوافذ" },
  { id: "report", label: "التقرير اليومي" },
  { id: "states", label: "الحالات الفارغة والتحميل" },
];

function Section({ id, title, desc, replaces, children }: { id: string; title: string; desc?: string; replaces: string[]; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 py-12">
      <div className="mb-7 flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold text-brand sm:text-[28px]">{title}</h2>
        {desc && <p className="max-w-[68ch] text-[15px] text-muted-foreground">{desc}</p>}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-muted-foreground">
          <span>يحل محل:</span>
          {replaces.map((r) => (
            <code key={r} dir="ltr" className="rounded-md bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-foreground">{r}</code>
          ))}
        </div>
      </div>
      {children}
    </section>
  );
}

function Swatch({ name, hex, dark }: { name: string; hex: string; dark?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <div className={cn("h-14 rounded-lg border border-black/5", dark ? "text-gold-50" : "text-burgundy-950")} style={{ background: hex }} />
      <span className="text-xs font-bold">{name}</span>
      <span dir="ltr" className="text-right font-mono text-[11px] text-muted-foreground">{hex}</span>
    </div>
  );
}

export function ComponentsPage() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);

  const [scope, setScope] = useState("all");
  const [navActive, setNavActive] = useState("dashboard");
  const [modal, setModal] = useState(false);
  const [days, setDays] = useState(["الأحد", "الثلاثاء", "الخميس"]);
  const [score, setScore] = useState(4.5);
  const [point, setPoint] = useState({ surahNumber: 67, ayah: 1 });
  const [notify, setNotify] = useState(true);
  const [agree, setAgree] = useState(false);
  const [halqa, setHalqa] = useState("omar");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(3);
  const [combo, setCombo] = useState("omar");
  const [multi, setMulti] = useState(["omar", "noor"]);
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 11, 3));
  const [otp, setOtp] = useState("2468");
  const [trackOpt, setTrackOpt] = useState("full");
  const [pagesGoal, setPagesGoal] = useState(4);
  const [stepVal, setStepVal] = useState(2);
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const [filters, setFilters] = useState(["watch"]);

  const columns: NdColumn<StudentRow>[] = useMemo(
    () => [
      { key: "name", header: "الطالب", render: (r) => <NdPersonCell name={r.name} sub={`حلقة ${r.halqa}`} /> },
      { key: "juz", header: "المحفوظ", render: (r) => <span className="tabular-nums">{toAr(r.juz)} أجزاء</span> },
      {
        key: "att",
        header: "الحضور",
        className: "min-w-40",
        render: (r) => (
          <div className="flex items-center gap-2">
            <NdProgress pct={r.attendance} variant={r.attendance < 70 ? "danger" : "brand"} className="h-1.5 w-24" />
            <span className="text-xs font-bold tabular-nums">{toAr(r.attendance)}٪</span>
          </div>
        ),
      },
      { key: "status", header: "الحالة", render: (r) => <NdBadge tone={STATUS[r.status].tone}>{STATUS[r.status].text}</NdBadge> },
      { key: "act", header: <span className="sr-only">إجراءات</span>, render: () => <NdButton variant="ghost" size="sm" iconOnly icon="ti-dots" aria-label="المزيد" /> },
    ],
    [],
  );
  const filtered = STUDENTS.filter((s) => s.name.includes(query.trim()));
  const teacher = PORTALS.teacher;

  return (
    <div dir="rtl" lang="ar" className="nd-root min-h-screen bg-background font-almarai text-foreground">
      <Toaster position="top-center" dir="rtl" />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-4">
            <NdLogo height={38} tone={dark ? "gold" : "color"} />
            <Separator orientation="vertical" className="hidden h-7 sm:block" />
            <span className="hidden text-sm font-bold text-muted-foreground sm:block">دليل التصميم الجديد للمنصة</span>
          </div>
          <div className="flex items-center gap-2">
            <a href="/components/landing" className="inline-flex h-8 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90">
              <Ti name="ti-world" className="text-base" />
              <span className="hidden sm:inline">الصفحة التعريفية</span>
            </a>
            <a href="/components/login" className="inline-flex h-8 items-center gap-2 rounded-lg border border-input px-3 text-xs font-bold transition-colors hover:border-gold-400">
              <Ti name="ti-login-2" className="text-base" />
              <span className="hidden sm:inline">تسجيل الدخول</span>
            </a>
            <NdButton variant="outline" size="sm" icon={dark ? "ti-sun" : "ti-moon"} onClick={() => setDark((d) => !d)}>
              {dark ? "الوضع النهاري" : "الوضع الليلي"}
            </NdButton>
          </div>
        </div>
      </header>

      <div className="mx-auto grid grid-cols-1 max-w-7xl gap-10 px-4 sm:px-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Index */}
        <nav aria-label="أقسام الدليل" className="hidden lg:block">
          <ul className="sticky top-24 flex flex-col gap-0.5 py-12 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-lg px-3 py-1.5 text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <main className="min-w-0 pb-24">
          {/* Intro */}
          <div className="border-b border-border pt-12 pb-10">
            <h1 className="text-3xl leading-snug font-extrabold sm:text-4xl">مكوّنات المنصة بالهوية الجديدة</h1>
            <p className="mt-3 max-w-[64ch] text-base leading-8 text-muted-foreground">
              كل مكوّن في المنصة الحالية أعيد بناؤه هنا بألوان دليل الهوية وخط المراعي، فوق مكوّنات shadcn.
              هذه الصفحة للمعاينة فقط؛ الشاشات الحالية لم تتغير. تحت كل قسم اسم الملف القديم الذي سيحل محله.
            </p>
          </div>

          <nav aria-label="أقسام الدليل" className="sticky top-16 z-20 -mx-4 flex gap-2 overflow-x-auto border-b border-border bg-background/90 px-4 py-3 backdrop-blur lg:hidden">
            {SECTIONS.map((sec) => (
              <a key={sec.id} href={`#${sec.id}`} className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-muted-foreground">{sec.label}</a>
            ))}
          </nav>

          <Section id="brand" title="الهوية" desc="الشعار الرسمي كما هو في الدليل دون أي تعديل، واللونان الرئيسيان مع تدرجاتهما، وخط المراعي بأوزانه الأربعة." replaces={["public/quran/logo.png", "quran.css :root"]}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid place-items-center rounded-2xl border border-border bg-card p-6"><NdLogo height={56} className="dark:hidden" /><NdLogo height={56} tone="gold" className="hidden dark:block" /></div>
                <div className="grid place-items-center rounded-2xl bg-deep p-6"><NdLogo tone="gold" height={56} /></div>
                <div className="grid place-items-center sm:col-span-2 rounded-2xl border border-border bg-card p-6"><NdLogo variant="stacked" height={120} /></div>
              </div>
              <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5">
                <div className="grid grid-cols-5 gap-2">
                  <Swatch name="عنابي ٩٥٠" hex="#2e1419" dark />
                  <Swatch name="عنابي ٧٠٠" hex="#582c36" dark />
                  <Swatch name="عنابي ٤٠٠" hex="#9c6875" dark />
                  <Swatch name="عنابي ١٠٠" hex="#efe0e3" />
                  <Swatch name="ورقي" hex="#faf7f2" />
                </div>
                <div className="grid grid-cols-5 gap-2">
                  <Swatch name="ذهبي ٧٠٠" hex="#7c6443" dark />
                  <Swatch name="ذهبي ٥٠٠" hex="#b59868" />
                  <Swatch name="ذهبي ٤٠٠" hex="#c9b183" />
                  <Swatch name="ذهبي ٢٠٠" hex="#e9dcc2" />
                  <Swatch name="ذهبي ٥٠" hex="#fbf8f2" />
                </div>
                <Separator />
                <div className="flex flex-col gap-1">
                  <p className="text-3xl font-extrabold">حلقات التحفيظ</p>
                  <p className="text-xl font-bold">متابعة الحفظ والمراجعة</p>
                  <p className="text-base font-normal">تسجيل الحضور والتقييم اليومي لكل طالب</p>
                  <p className="text-sm font-light text-muted-foreground">نص المحتوى بالوزن الخفيف كما يطلب دليل الهوية.</p>
                  <p className="mt-2 font-quran text-xl text-gold-ink">﴿ إِنَّا نَحْنُ نَزَّلْنَا الذِّكْرَ وَإِنَّا لَهُ لَحَافِظُونَ ﴾</p>
                </div>
              </div>
            </div>
          </Section>

          <Separator />

          <Section id="portal" title="اختيار البوابة" desc="أول شاشة يراها المستخدم. البطاقات على شكل محراب مأخوذ من الشعار، وهو العنصر الوحيد الذي يحمل زخرفة في النظام كله." replaces={["components/PortalScreen.tsx"]}>
            <NdPortalScreen onSelect={(k) => toast(`تم اختيار ${k === "student" ? "بوابة الطالب" : k === "teacher" ? "بوابة المعلم" : k === "admin" ? "بوابة الإدارة" : "بوابة ولي الأمر"}`)} />
          </Section>

          <Separator />

          <Section id="shell" title="هيكل الصفحة" desc="القائمة الجانبية والشريط العلوي ببيانات بوابة المعلم الحقيقية من ملف الإعدادات. جرّب التنقل بين العناصر." replaces={["components/Sidebar.tsx", "components/Topbar.tsx", "components/PageOutlet.tsx"]}>
            <NdAppShell
              sidebar={
                <NdSidebar
                  nav={teacher.nav}
                  active={navActive}
                  onSelect={setNavActive}
                  portalBadge={teacher.badge}
                  user={{ name: "أحمد الشهري", role: "معلم حلقة عمر بن الخطاب" }}
                  dark={dark}
                  onToggleTheme={() => setDark((d) => !d)}
                  onLogout={() => toast("تم تسجيل الخروج")}
                />
              }
              topbar={
                <NdTopbar
                  icon="ti-home"
                  crumb="بوابة المعلم"
                  title="لوحتي"
                  actions={
                    <>
                      <NdButton variant="ghost" size="sm" iconOnly icon="ti-bell" aria-label="الإشعارات" />
                      <NdButton size="sm" icon="ti-plus">تسجيل حضور</NdButton>
                    </>
                  }
                />
              }
            >
              <NdAyahBar />
              <NdStatsRow items={STATS} />
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.3fr_1fr]">
                <NdCard title="الأعلى أداءً هذا الأسبوع" icon="ti-trophy" headerExtra={<NdBadge tone="gold" dot={false}>أسبوعي</NdBadge>}>
                  <NdLeaderboard rows={LEADERS.slice(0, 4)} />
                </NdCard>
                <NdCard title="حلقتي اليوم" icon="ti-building-mosque">
                  <NdInfoRow icon="ti-clock" label="الموعد" value="بعد العصر حتى المغرب" />
                  <NdInfoRow icon="ti-users" label="الطلاب" value={`${toAr(21)} طالباً`} />
                  <NdInfoRow icon="ti-calendar" label="أيام الحلقة" value="الأحد إلى الخميس" />
                  <NdInfoRow icon="ti-target-arrow" label="هدف اليوم" value="سورة الملك ١–١٥" valueClassName="text-brand" />
                </NdCard>
              </div>
            </NdAppShell>
          </Section>

          <Separator />

          <Section id="buttons" title="الأزرار" desc="العنابي للإجراء الرئيسي في الشاشة، والذهبي للإجراء المميز مثل الحفظ النهائي، والإطار للإجراءات الثانوية." replaces={[".topbar-btn", ".btn-primary", ".btn-ghost", ".btn-danger"]}>
            <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-center gap-3">
                <NdButton icon="ti-device-floppy">حفظ التقييم</NdButton>
                <NdButton variant="gold" icon="ti-send">إرسال التقرير</NdButton>
                <NdButton variant="outline" icon="ti-download">تنزيل PDF</NdButton>
                <NdButton variant="ghost" icon="ti-x">إلغاء</NdButton>
                <NdButton variant="danger" icon="ti-trash">حذف الطالب</NdButton>
                <NdButton disabled>غير متاح</NdButton>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <NdButton size="sm">صغير</NdButton>
                <NdButton>متوسط</NdButton>
                <NdButton size="lg">كبير</NdButton>
                <NdButton iconOnly icon="ti-edit" aria-label="تعديل" variant="outline" />
                <NdButton iconOnly size="sm" icon="ti-dots" aria-label="المزيد" variant="ghost" />
              </div>
            </div>
          </Section>

          <Separator />

          <Section id="badges" title="الشارات والتنبيهات" desc="ألوان الحالات هادئة لتتناسب مع العنابي والذهبي. الأسماء القديمة (green / red / blue) ما زالت تعمل." replaces={["common/Badge.tsx", "common/Alert.tsx", "common/ScopeTabs.tsx"]}>
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                <NdBadge tone="brand">حلقة عمر</NdBadge>
                <NdBadge tone="gold">مسار خاص</NdBadge>
                <NdBadge tone="success">حاضر</NdBadge>
                <NdBadge tone="warning">متأخر</NdBadge>
                <NdBadge tone="danger">غائب</NdBadge>
                <NdBadge tone="info">معتذر</NdBadge>
                <NdBadge tone="neutral">موقوف</NdBadge>
              </div>
              <NdSegmented
                value={scope}
                onChange={setScope}
                options={[
                  { value: "all", label: "كل الحلقات", icon: "ti-layout-grid" },
                  { value: "omar", label: "عمر بن الخطاب" },
                  { value: "abubakr", label: "أبو بكر الصديق" },
                ]}
              />
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <NdAlert tone="info" title="تذكير">اختبار الجزء الثلاثين يوم الخميس.</NdAlert>
                <NdAlert tone="success" title="تم الحفظ">سُجّل حضور ١٨ طالباً لهذا اليوم.</NdAlert>
                <NdAlert tone="warning" title="تنبيه">٣ طلاب لم يُقيَّموا بعد في حلقة اليوم.</NdAlert>
                <NdAlert tone="danger" title="تعذّر الحفظ">انقطع الاتصال. تحقق من الإنترنت ثم أعد المحاولة.</NdAlert>
              </div>
            </div>
          </Section>

          <Separator />

          <Section id="cards" title="البطاقات والأرقام" desc="بطاقة الرأس العنابية تُستخدم مرة واحدة في الصفحة لأهم رقم؛ بقية البطاقات بإطار خفيف بلا ظلال." replaces={["common/Card.tsx", "common/BentoTile.tsx", "common/StatsRow.tsx", "common/HalqaRow.tsx", "common/ProgressBar.tsx", "common/AyahBar.tsx"]}>
            <NdBentoGrid>
              <NdBentoTile feature span="2" tall label="ختم الطالب" icon="ti-crown">
                <div className="flex h-full flex-col justify-end gap-3">
                  <p className="text-5xl font-extrabold text-gold-50 tabular-nums">٢٢ <span className="text-xl font-bold text-gold-300">جزءاً من ٣٠</span></p>
                  <NdProgress pct={73} variant="gold" className="bg-white/15" />
                  <p className="text-sm text-gold-50/70">عبدالله الحميداني، باقي ٨ أجزاء على الختم</p>
                </div>
              </NdBentoTile>
              <NdBentoTile label="الحضور" icon="ti-calendar-check" badge={<NdBadge tone="success">٩٢٪</NdBadge>}>
                <p className="text-3xl font-extrabold tabular-nums">١٨ <span className="text-base font-normal text-muted-foreground">من ٢١</span></p>
                <NdProgress pct={86} className="mt-3" />
              </NdBentoTile>
              <NdBentoTile label="المراجعة" icon="ti-repeat">
                <p className="text-3xl font-extrabold tabular-nums">٤ <span className="text-base font-normal text-muted-foreground">صفحات اليوم</span></p>
              </NdBentoTile>
              <NdBentoTile span="2" label="النقاط" icon="ti-star">
                <p className="text-3xl font-extrabold text-gold-ink tabular-nums">١٬٢٤٠ نقطة</p>
                <p className="mt-1 text-sm text-muted-foreground">يمكن استبدالها في متجر الحلقة</p>
              </NdBentoTile>
            </NdBentoGrid>
          </Section>

          <Separator />

          <Section id="ranking" title="الترتيب ولوحة الشرف" desc="منصة التتويج بدرجات على شكل محراب للمراكز الثلاثة الأولى، وقائمة الترتيب، وقائمة المتابعة للطلاب المتعثرين." replaces={["common/HonorBoard.tsx", "common/Leaderboard.tsx"]}>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <NdCard title="لوحة الشرف" icon="ti-award">
                <NdHonorBoard rows={LEADERS} />
              </NdCard>
              <div className="flex flex-col gap-5">
                <NdCard title="الترتيب" icon="ti-list-numbers">
                  <NdLeaderboard rows={LEADERS} />
                </NdCard>
                <NdCard title="قائمة المتابعة" icon="ti-alert-triangle">
                  <NdLeaderboard rows={WATCH} variant="watch" />
                </NdCard>
              </div>
            </div>
          </Section>

          <Separator />

          <Section id="charts" title="الرسوم" desc="مبنية على مكوّن الرسوم في shadcn، بألوان الهوية والحالات." replaces={["common/Donut.tsx"]}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <NdCard title="حضور اليوم" icon="ti-chart-donut">
                <NdDonut
                  centerNum="٨٦٪"
                  centerSub="نسبة الحضور"
                  data={[
                    { name: "حاضر", value: 18, color: "var(--nd-series-1)" },
                    { name: "معتذر", value: 1, color: "var(--nd-series-2)" },
                    { name: "غائب", value: 2, color: "var(--nd-danger)" },
                  ]}
                />
              </NdCard>
              <NdCard title="مستوى التسميع" icon="ti-chart-pie">
                <NdDonut
                  centerNum={toAr(21)}
                  centerSub="طالباً"
                  data={[
                    { name: "ممتاز", value: 9, color: "var(--nd-series-1)" },
                    { name: "جيد جداً", value: 7, color: "var(--nd-series-3)" },
                    { name: "جيد", value: 3, color: "var(--nd-series-2)" },
                    { name: "يحتاج مراجعة", value: 2, color: "var(--nd-series-4)" },
                  ]}
                />
              </NdCard>
            </div>
          </Section>

          <Section id="charts-more" title="رسوم المتابعة" desc="ألوان السلاسل مُتحقق منها لعمى الألوان في الوضعين. كل رسم فيه تلميح عند المرور، والوقت يسير من اليمين إلى اليسار." replaces={["pages/admin/AdminReports.tsx", "pages/admin/AdminKpis.tsx", "common/ReportsDashboard.tsx"]}>
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <NdSparkStat label="نسبة الحضور" value="٩٢٪" delta="+٣٪ عن الشهر الماضي" up data={[84, 86, 85, 88, 87, 90, 92]} icon="ti-calendar-check" />
                <NdSparkStat label="صفحات محفوظة هذا الأسبوع" value="٥٠٨" delta="+٤٢ صفحة" up data={[380, 410, 395, 450, 470, 466, 508]} icon="ti-book" />
                <NdSparkStat label="واجبات متأخرة" value="١٤" delta="+٥ عن الأسبوع الماضي" up={false} data={[6, 8, 7, 9, 11, 9, 14]} icon="ti-clock-exclamation" />
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <NdCard title="نسبة الحضور الأسبوعية" icon="ti-chart-area-line"><NdAreaTrend data={ATTEND_TREND} xKey="week" yKey="rate" label="نسبة الحضور" unit="٪" domain={[70, 100]} /></NdCard>
                <NdCard title="متوسط التقييم لكل حلقة" icon="ti-chart-line">
                  <NdLineCompare data={SCORES} xKey="month" unit="" domain={[60, 100]} series={[{ key: "omar", label: "عمر" }, { key: "abubakr", label: "أبو بكر" }, { key: "othman", label: "عثمان" }]} />
                </NdCard>
                <NdCard title="الصفحات المحفوظة هذا الشهر" icon="ti-chart-bar"><NdBarRank data={PAGES} xKey="halqa" yKey="pages" label="صفحة" highlight="عمر" /></NdCard>
                <NdCard title="الحضور اليومي هذا الأسبوع" icon="ti-chart-histogram"><NdStackedStatus data={DAILY} xKey="day" /></NdCard>
              </div>
              <NdCard title="خريطة الحضور: حلقة عمر بن الخطاب" icon="ti-calendar-stats" headerExtra={<NdBadge tone="gold" dot={false}>آخر ١٨ أسبوعاً</NdBadge>}>
                <NdAttendanceCalendar days={ATTENDANCE_DAYS} today={TODAY} />
              </NdCard>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <NdCard title="مهارات الطالب" icon="ti-chart-radar"><NdSkillRadar data={SKILLS} /></NdCard>
                <NdCard title="هدف الشهر" icon="ti-target-arrow">
                  <div className="flex flex-col items-center gap-3 py-2">
                    <NdGoalRing value={16} target={20} label="صفحة" sub="صفحة من هدف ٢٠" />
                    <p className="text-center text-sm text-muted-foreground">باقي ٤ صفحات لبلوغ هدف الشهر</p>
                  </div>
                </NdCard>
              </div>
              <NdCard title="أجزاء القرآن: عبدالله الحميداني" icon="ti-book-2">
                <NdJuzGrid done={[30, 29, 28, 27, 26, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]} review={[3, 27]} current={18} />
              </NdCard>
            </div>
          </Section>

          <Separator />

          <Section id="inputs" title="القوائم والحقول المتقدمة" desc="قوائم منسدلة قابلة للبحث، اختيار متعدد، تاريخ بالعربية، رمز تحقق، ورفع ملفات. كلها من مكوّنات shadcn وتعمل باللمس." replaces={["common/ContextPicker.tsx", "common/OpenWardPicker.tsx", "common/TableTools.tsx", "common/StudentPointsModal.tsx"]}>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <NdCard title="القوائم المنسدلة" icon="ti-selector">
                <div className="flex flex-col gap-4">
                  <NdField label="الحلقة (بحث)">{(id) => <NdCombobox id={id} options={HALQAS} value={combo} onChange={setCombo} searchPlaceholder="ابحث باسم الحلقة" />}</NdField>
                  <NdField label="حلقات التقرير" hint="اختر حلقة أو أكثر">{(id) => <NdMultiSelect id={id} options={HALQAS} value={multi} onChange={setMulti} />}</NdField>
                  <NdField label="تاريخ الاختبار">{(id) => <NdDatePicker id={id} value={date} onChange={setDate} />}</NdField>
                  <div className="flex flex-wrap items-center gap-3 border-t border-dashed border-input pt-4">
                    <NdFilterMenu options={[{ value: "active", label: "منتظم" }, { value: "watch", label: "يحتاج متابعة" }, { value: "paused", label: "موقوف" }]} value={filters} onChange={setFilters} label="الحالة" />
                    <NdActionsMenu
                      items={[
                        { label: "عرض الملف", icon: "ti-user", onSelect: () => toast("عرض الملف") },
                        { label: "تعديل البيانات", icon: "ti-edit", onSelect: () => toast("تعديل البيانات") },
                        { label: "مراسلة ولي الأمر", icon: "ti-message", onSelect: () => toast("مراسلة ولي الأمر") },
                        "separator",
                        { label: "إيقاف الطالب", icon: "ti-player-pause", onSelect: () => toast("أُوقف الطالب"), danger: true },
                      ]}
                    />
                    <NdUserMenu name="أحمد الشهري" role="معلم" onSelect={(k) => (k === "theme" ? setDark((d) => !d) : toast(k))} />
                  </div>
                </div>
              </NdCard>
              <NdCard title="حقول الإدخال" icon="ti-forms">
                <div className="flex flex-col gap-4">
                  <NdField label="البحث برقم الهوية">{(id) => <NdIconInput id={id} icon="ti-id" inputMode="numeric" placeholder="١٠xxxxxxxx" />}</NdField>
                  <NdField label="رسوم الدورة">{(id) => <NdIconInput id={id} icon="ti-cash" inputMode="decimal" placeholder="٠" addon="ريال" />}</NdField>
                  <NdField label="جوال ولي الأمر">{(id) => <NdPhoneInput id={id} value={phone} onChange={setPhone} />}</NdField>
                  <NdField label="كلمة المرور الجديدة" hint="٨ أحرف على الأقل">{(id) => <NdPasswordInput id={id} placeholder="••••••••" />}</NdField>
                  <NdField label="ملاحظة لولي الأمر">{(id) => <NdTextareaCounter id={id} value={note} onChange={setNote} max={160} placeholder="تظهر الملاحظة في تقرير اليوم" />}</NdField>
                </div>
              </NdCard>
              <NdCard title="الاختيار والقيم" icon="ti-adjustments">
                <div className="flex flex-col gap-6">
                  <NdRadioCards options={TRACK_OPTS} value={trackOpt} onChange={setTrackOpt} />
                  <NdSlider label="الحفظ اليومي" value={pagesGoal} onChange={setPagesGoal} min={1} max={10} unit=" صفحات" />
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-bold">نقاط إضافية للطالب</span>
                    <NdStepper label="نقاط إضافية" value={stepVal} onChange={setStepVal} max={10} />
                  </div>
                </div>
              </NdCard>
              <NdCard title="رمز التحقق ورفع الملفات" icon="ti-shield-lock">
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-bold">رمز التحقق</span>
                    <NdOtp value={otp} onChange={setOtp} />
                  </div>
                  <NdFileDrop />
                </div>
              </NdCard>
            </div>
          </Section>

          <Separator />

          <Section id="widgets" title="مكوّنات التطبيق" desc="عناصر جاهزة لشاشات الطالب وولي الأمر والمعلم: بطاقة الطالب، السجل الزمني، الإشعارات، جدول الأسبوع، ومتجر النقاط." replaces={["pages/parent/ParentTimeline.tsx", "pages/student/StudentSchedule.tsx", "pages/student/StudentStore.tsx", "pages/teacher/TeacherStudents.tsx"]}>
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
                <NdBreadcrumb items={[{ label: "بوابة المعلم", href: "#" }, { label: "الخطط القرآنية", href: "#" }, { label: "خطة جديدة" }]} />
                <NdProgressSteps steps={["بيانات الخطة", "الطلاب", "الجدول", "المراجعة"]} current={2} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <NdStudentCard name="عبدالله الحميداني" halqa="عمر بن الخطاب" track="حفظ كامل" juz={22} attendance={98} points={1240} status={{ tone: "success", text: "منتظم" }} onOpen={() => toast("ملف الطالب")} />
                <NdStudentCard name="خالد المطيري" halqa="عثمان بن عفان" track="عشرة أجزاء" juz={4} attendance={61} points={180} status={{ tone: "warning", text: "يحتاج متابعة" }} onOpen={() => toast("ملف الطالب")} />
                <NdStudentCard name="يوسف القحطاني" halqa="أبي بكر الصديق" track="عشرون جزءاً" juz={9} attendance={94} points={760} status={{ tone: "success", text: "منتظم" }} onOpen={() => toast("ملف الطالب")} />
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <NdCard title="سجل عبدالله" icon="ti-timeline">
                  <NdTimeline
                    items={[
                      { id: "1", icon: "ti-microphone", tone: "success", title: "سمّع سورة الملك ١–١٥", meta: "اليوم ٥:١٠ م", body: "الدرجة ٩ من ١٠. أحسنت، راجع مخارج الحروف في الآية ٨." },
                      { id: "2", icon: "ti-calendar-check", tone: "brand", title: "حضر حلقة عمر بن الخطاب", meta: "اليوم ٤:٣٠ م" },
                      { id: "3", icon: "ti-star", tone: "gold", title: "حصل على ٥٠ نقطة", meta: "أمس", body: "مكافأة إتمام الجزء الثاني والعشرين." },
                      { id: "4", icon: "ti-alert-triangle", tone: "warning", title: "واجب المراجعة متأخر", meta: "قبل يومين" },
                    ]}
                  />
                </NdCard>
                <NdCard title="الإشعارات" icon="ti-bell">
                  <NdNotifications
                    onReadAll={() => toast("عُلّمت كمقروءة")}
                    items={[
                      { id: "a", icon: "ti-message", tone: "info", title: "رسالة جديدة من الشيخ أحمد الشهري", time: "قبل ٥ دقائق", unread: true },
                      { id: "b", icon: "ti-file-check", tone: "success", title: "صدر التقرير اليومي لحلقة عمر بن الخطاب", time: "قبل ساعة", unread: true },
                      { id: "c", icon: "ti-calendar-event", tone: "gold", title: "اختبار الجزء الثلاثين يوم الخميس", time: "أمس" },
                    ]}
                  />
                </NdCard>
              </div>
              <NdCard title="جدول الأسبوع" icon="ti-calendar-week">
                <NdWeekSchedule
                  today="الثلاثاء"
                  sessions={[
                    { day: "الأحد", time: "٤:٣٠ م", title: "حفظ: سورة الملك", place: "جامع العماير", kind: "hifz" },
                    { day: "الاثنين", time: "٤:٣٠ م", title: "مراجعة الجزء ٢٩", place: "جامع العماير", kind: "review" },
                    { day: "الثلاثاء", time: "٤:٣٠ م", title: "حفظ: سورة القلم", place: "جامع العماير", kind: "hifz" },
                    { day: "الأربعاء", time: "٤:٣٠ م", title: "مراجعة الجزء ٣٠", place: "جامع العماير", kind: "review" },
                    { day: "الخميس", time: "٥:٠٠ م", title: "اختبار الجزء ٣٠", place: "قاعة الجمعية", kind: "test" },
                  ]}
                />
              </NdCard>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <NdRewardCard title="مصحف التجويد الملون" cost={800} balance={1240} icon="ti-book" stock={6} onRedeem={() => toast.success("تم الاستبدال")} />
                <NdRewardCard title="قسيمة مكتبة" cost={1500} balance={1240} icon="ti-ticket" onRedeem={() => {}} />
                <NdRewardCard title="رحلة الحلقة" cost={1000} balance={1240} icon="ti-bus" stock={0} onRedeem={() => {}} />
                <NdRewardCard title="شهادة تميز" cost={300} balance={1240} icon="ti-certificate" stock={20} onRedeem={() => toast.success("تم الاستبدال")} />
              </div>
              <NdCard title="أسئلة شائعة" icon="ti-help-circle">
                <NdFaq items={[{ q: "كيف أغيّر حلقة الطالب؟", a: "من ملف الطالب اختر «تعديل البيانات» ثم الحلقة الجديدة." }, { q: "متى يصدر التقرير اليومي؟", a: "بعد أن يسجل المعلم الحضور والتقييم، ويمكن إرساله لأولياء الأمور مباشرة." }]} />
              </NdCard>
            </div>
          </Section>

          <Separator />

          <Section id="forms" title="النماذج" desc="حقول shadcn بمحاذاة اليمين. الجوال والبريد باتجاه LTR. حقل الدرجة يقبل الأرقام العربية والكسور كما في المنصة الحالية." replaces={[".form-input", ".form-group", "common/ScoreInput.tsx", "common/DaysOfWeekPicker.tsx", "common/SurahRangePicker.tsx", "common/FormSection.tsx"]}>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <NdCard title="بيانات الطالب" icon="ti-user-plus">
                <div className="flex flex-col gap-4">
                  <NdField label="اسم الطالب">{(id) => <NdInput id={id} placeholder="الاسم الرباعي" />}</NdField>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <NdField label="جوال ولي الأمر" hint="يبدأ بـ ٠٥">{(id) => <NdInput id={id} ltr inputMode="tel" placeholder="05xxxxxxxx" />}</NdField>
                    <NdField label="البريد الإلكتروني" error="صيغة البريد غير صحيحة">
                      {(id) => <NdInput id={id} ltr type="email" defaultValue="parent@" aria-invalid />}
                    </NdField>
                  </div>
                  <NdField label="الحلقة">
                    {(id) => (
                      <NdSelect
                        id={id}
                        value={halqa}
                        onChange={setHalqa}
                        options={[
                          { value: "omar", label: "حلقة عمر بن الخطاب" },
                          { value: "abubakr", label: "حلقة أبي بكر الصديق" },
                          { value: "othman", label: "حلقة عثمان بن عفان" },
                        ]}
                      />
                    )}
                  </NdField>
                  <NdField label="ملاحظات">{(id) => <NdTextarea id={id} placeholder="أي ملاحظة عن مستوى الطالب" />}</NdField>
                  <div className="flex flex-wrap gap-6">
                    <NdSwitch checked={notify} onChange={setNotify} label="إشعار ولي الأمر بالغياب" />
                    <NdCheckbox checked={agree} onChange={setAgree} label="تمت مراجعة البيانات" />
                  </div>
                </div>
              </NdCard>
              <div className="flex flex-col gap-5">
                <NdCard title="تقييم التسميع" icon="ti-microphone">
                  <div className="flex flex-col gap-1">
                    {[
                      { l: "الحفظ", m: 5 },
                      { l: "التجويد", m: 3 },
                      { l: "مخارج الحروف", m: 2 },
                    ].map((c) => (
                      <div key={c.l} className="flex items-center justify-between border-b border-dashed border-input py-2.5 last:border-b-0">
                        <span className="text-sm font-bold">{c.l}</span>
                        <NdScoreInput label={c.l} max={c.m} value={c.l === "الحفظ" ? score : 0} onChange={(n) => c.l === "الحفظ" && setScore(n)} />
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">جرّب كتابة ٧ في خانة الحفظ لترى تنبيه الحد الأقصى.</p>
                </NdCard>
                <NdCard title="أيام الخطة" icon="ti-calendar">
                  <NdDaysPicker value={days} onChange={setDays} disabledDays={["الجمعة"]} />
                </NdCard>
                <NdCard title="نطاق الحفظ" icon="ti-book-2">
                  <NdSurahPoint label="من" value={point} onChange={setPoint} />
                </NdCard>
              </div>
            </div>
          </Section>

          <Separator />

          <Section id="tables" title="الجداول" desc="جدول shadcn مع البحث والترقيم. الصف يتلوّن بالذهبي الفاتح عند المرور." replaces={[".data-table", "common/TableTools.tsx", "common/Pagination.tsx"]}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <NdSearch value={query} onChange={setQuery} placeholder="ابحث باسم الطالب" />
              <div className="flex gap-2">
                <NdButton variant="outline" size="sm" icon="ti-filter">تصفية</NdButton>
                <NdButton size="sm" icon="ti-plus">إضافة طالب</NdButton>
              </div>
            </div>
            <NdTable columns={columns} rows={filtered} empty="لا يوجد طالب بهذا الاسم" />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>عرض {toAr(filtered.length)} من {toAr(248)} طالباً</span>
              <NdPagination page={page} pages={12} onChange={setPage} />
            </div>
          </Section>

          <Separator />

          <Section id="dialogs" title="النوافذ" desc="نافذة shadcn بحد ذهبي علوي، تُغلق بزر Esc أو بالنقر خارجها، وتعيد التركيز للزر الذي فتحها." replaces={["common/Modal.tsx", "common/MessageParentsModal.tsx", "common/StudentPointsModal.tsx"]}>
            <div className="flex flex-wrap gap-3">
              <NdButton icon="ti-message" onClick={() => setModal(true)}>مراسلة أولياء الأمور</NdButton>
              <NdButton variant="outline" icon="ti-bell" onClick={() => toast.success("أُرسل التذكير إلى ٢١ ولي أمر")}>إشعار سريع</NdButton>
            </div>
            <NdModal
              open={modal}
              onClose={() => setModal(false)}
              title="مراسلة أولياء الأمور"
              description="تصل الرسالة إلى أولياء أمور طلاب حلقة عمر بن الخطاب."
              footer={
                <>
                  <NdButton icon="ti-send" onClick={() => { setModal(false); toast.success("أُرسلت الرسالة إلى ٢١ ولي أمر"); }}>إرسال الرسالة</NdButton>
                  <NdButton variant="ghost" onClick={() => setModal(false)}>إلغاء</NdButton>
                </>
              }
            >
              <NdField label="نص الرسالة">{(id) => <NdTextarea id={id} defaultValue="السلام عليكم، نذكّركم باختبار الجزء الثلاثين يوم الخميس." />}</NdField>
            </NdModal>
          </Section>

          <Separator />

          <Section id="report" title="التقرير اليومي" desc="نفس محتوى رسالة الواتساب الحالية، بأيقونات بدل الرموز التعبيرية. يصلح للطباعة وتصدير PDF." replaces={["common/DailyReportCard.tsx", "common/DailyReportComposer.tsx"]}>
            <NdDailyReportSheet report={REPORT} />
          </Section>

          <Separator />

          <Section id="states" title="الحالات الفارغة والتحميل" desc="الحالة الفارغة تقول للمستخدم ما الخطوة التالية، والتحميل يحاكي شكل المحتوى القادم." replaces={["common/Skeleton.tsx", ".lb-empty", ".donut-empty", ".honor-empty"]}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <NdCard title="واجبات الحلقة" icon="ti-list-check">
                <NdEmpty icon="ti-clipboard-list" action={<NdButton size="sm" icon="ti-plus">إضافة واجب</NdButton>}>
                  لا توجد واجبات لهذا الأسبوع
                </NdEmpty>
              </NdCard>
              <NdCard title="جارٍ التحميل" icon="ti-loader-2">
                <div className="flex flex-col gap-4">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-3">
                      <NdSkeleton className="size-10 rounded-full" />
                      <div className="flex flex-1 flex-col gap-2">
                        <NdSkeleton className="h-3.5 w-1/2" />
                        <NdSkeleton className="h-3 w-1/3" />
                      </div>
                      <NdSkeleton className="h-2 w-24" />
                    </div>
                  ))}
                </div>
              </NdCard>
            </div>
          </Section>
        </main>
      </div>
    </div>
  );
}
