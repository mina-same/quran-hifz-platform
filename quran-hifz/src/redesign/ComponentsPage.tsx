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

/* ── Page chrome ─────────────────────────────────────────────── */
const SECTIONS = [
  { id: "brand", label: "الهوية" },
  { id: "portal", label: "اختيار البوابة" },
  { id: "shell", label: "هيكل الصفحة" },
  { id: "buttons", label: "الأزرار" },
  { id: "badges", label: "الشارات والتنبيهات" },
  { id: "cards", label: "البطاقات والأرقام" },
  { id: "ranking", label: "الترتيب ولوحة الشرف" },
  { id: "charts", label: "الرسوم" },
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
              الصفحة التعريفية
            </a>
            <NdButton variant="outline" size="sm" icon={dark ? "ti-sun" : "ti-moon"} onClick={() => setDark((d) => !d)}>
              {dark ? "الوضع النهاري" : "الوضع الليلي"}
            </NdButton>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-8 lg:grid-cols-[200px_minmax(0,1fr)]">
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

          <Section id="brand" title="الهوية" desc="الشعار الرسمي كما هو في الدليل دون أي تعديل، واللونان الرئيسيان مع تدرجاتهما، وخط المراعي بأوزانه الأربعة." replaces={["public/quran/logo.png", "quran.css :root"]}>
            <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid place-items-center rounded-2xl border border-border bg-card p-6"><NdLogo height={64} /></div>
                <div className="grid place-items-center rounded-2xl bg-burgundy-800 p-6"><NdLogo tone="gold" height={64} /></div>
                <div className="col-span-2 grid place-items-center rounded-2xl border border-border bg-card p-6"><NdLogo variant="stacked" height={120} /></div>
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
              <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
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
              <div className="grid gap-3 md:grid-cols-2">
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
            <div className="grid gap-5 lg:grid-cols-2">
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
            <div className="grid gap-5 md:grid-cols-2">
              <NdCard title="حضور اليوم" icon="ti-chart-donut">
                <NdDonut
                  centerNum="٨٦٪"
                  centerSub="نسبة الحضور"
                  data={[
                    { name: "حاضر", value: 18, color: "var(--color-burgundy-700)" },
                    { name: "معتذر", value: 1, color: "var(--color-gold-400)" },
                    { name: "غائب", value: 2, color: "var(--nd-danger)" },
                  ]}
                />
              </NdCard>
              <NdCard title="مستوى التسميع" icon="ti-chart-pie">
                <NdDonut
                  centerNum={toAr(21)}
                  centerSub="طالباً"
                  data={[
                    { name: "ممتاز", value: 9, color: "var(--color-burgundy-700)" },
                    { name: "جيد جداً", value: 7, color: "var(--color-burgundy-400)" },
                    { name: "جيد", value: 3, color: "var(--color-gold-400)" },
                    { name: "يحتاج مراجعة", value: 2, color: "var(--color-gold-200)" },
                  ]}
                />
              </NdCard>
            </div>
          </Section>

          <Separator />

          <Section id="forms" title="النماذج" desc="حقول shadcn بمحاذاة اليمين. الجوال والبريد باتجاه LTR. حقل الدرجة يقبل الأرقام العربية والكسور كما في المنصة الحالية." replaces={[".form-input", ".form-group", "common/ScoreInput.tsx", "common/DaysOfWeekPicker.tsx", "common/SurahRangePicker.tsx", "common/FormSection.tsx"]}>
            <div className="grid gap-5 lg:grid-cols-2">
              <NdCard title="بيانات الطالب" icon="ti-user-plus">
                <div className="flex flex-col gap-4">
                  <NdField label="اسم الطالب">{(id) => <NdInput id={id} placeholder="الاسم الرباعي" />}</NdField>
                  <div className="grid gap-4 sm:grid-cols-2">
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
            <div className="grid gap-5 md:grid-cols-2">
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
