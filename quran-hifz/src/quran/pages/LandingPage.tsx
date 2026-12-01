import { useTheme } from "../context/ThemeContext";
import {
  NdCtaBanner,
  NdFeatureRow,
  NdLandingFooter,
  NdLandingHeader,
  NdLandingHero,
  NdLandingSection,
  NdLandingStats,
  NdPortalFeatures,
  NdSectionHead,
  NdSteps,
  NdTestimonials,
  NdTracks,
} from "@/redesign/components";

/**
 * Public landing page — new design (src/redesign/components/landing.tsx).
 * Content is unchanged from the previous version of this page.
 */

const VIDEO_HERO = "/10661535-hd_1920_1080_30fps.mp4";
const IMG_STUDY = "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=900&q=80&auto=format";
const IMG_QURAN = "https://images.unsplash.com/photo-1585036156171-384164a8c675?w=900&q=80&auto=format";

const STATS = [
  { num: 200, label: "طالب مسجّل", icon: "ti-users" },
  { num: 15, label: "حلقة نشطة", icon: "ti-school" },
  { num: 12, label: "معلم متخصص", icon: "ti-chalkboard" },
  { num: 5, label: "مسجد شريك", icon: "ti-building-arch" },
];

const PORTALS = [
  { icon: "ti-book-2", title: "بوابة الطالب", features: ["خطة الحفظ الشخصية", "سجل الحضور والغياب", "الواجبات والمراجعة", "جدول الحلقة", "نقاطي ومتجر المكافآت", "الرسائل مع المعلم"] },
  { icon: "ti-chalkboard", title: "بوابة المعلم", features: ["إدارة حلقاتي وطلابي", "تسجيل الحضور اليومي", "تسجيل دروس الحلقة", "واجبات الحلقة والتقييم", "الخطط الفردية للطلاب", "تقارير الأداء"] },
  { icon: "ti-layout-dashboard", title: "بوابة الإدارة", features: ["لوحة تحكم شاملة", "إدارة الطلاب والمعلمين", "إدارة الحلقات والمساجد", "مسارات", "مؤشرات الأداء (KPIs)", "تقارير وإحصائيات"] },
  { icon: "ti-user-heart", title: "بوابة ولي الأمر", features: ["مسيرة الحفظ لابني", "الدروس المسجّلة", "متابعة الواجبات", "سجل الحضور", "الرسائل مع المعلم"] },
];

const MASARAT = [
  { name: "حفظ كامل", desc: "ختم القرآن الكريم كاملاً ٣٠ جزءاً", icon: "ti-star", juz: 30 },
  { name: "عشرون جزءاً", desc: "حفظ الجزء الأول حتى العشرين", icon: "ti-bookmark", juz: 20 },
  { name: "عشرة أجزاء", desc: "المبتدئون الساعون لحفظ عشرة أجزاء", icon: "ti-book", juz: 10 },
  { name: "خمسة أجزاء", desc: "مسار المبتدئين وصغار السن", icon: "ti-seedling", juz: 5 },
];

const HOW_IT_WORKS = [
  { title: "تسجيل الطالب", desc: "يسجّل المدير الطالب ويحدد المسار المناسب بناءً على مستواه", icon: "ti-user-plus" },
  { title: "ربط الحلقة", desc: "يُعيَّن الطالب في حلقته ومسجده ويرتبط بمعلمه", icon: "ti-link" },
  { title: "المتابعة اليومية", desc: "يسجّل المعلم الحضور والواجبات، ويتابع ولي الأمر من بوابته", icon: "ti-calendar-check" },
  { title: "التقييم والتقدم", desc: "نقاط تحفيزية وتقارير دورية تُظهر تقدم كل طالب", icon: "ti-trophy" },
];

const TESTIMONIALS = [
  { name: "أحمد عبدالله السهلي", role: "ولي أمر طالب", quote: "المنصة غيّرت طريقة متابعتي لابني. أرى تقدمه يومياً من جوالي دون الحاجة للتواصل المستمر مع المعلم." },
  { name: "الشيخ نصر محمد", role: "معلم قرآن، حلقة النور", quote: "وفّرت عليّ ساعات في تسجيل الحضور وإعداد التقارير. أنصح بها كل معلم يريد التركيز على التعليم." },
  { name: "عبدالله خالد", role: "طالب، مسار حفظ كامل", quote: "نقاط المكافآت حفّزتني على الاجتهاد يوماً بعد يوم. وصلت للجزء العشرين بفضل الله ثم بهذا النظام!" },
];

export function LandingPage({ onLogin }: { onLogin: () => void }) {
  const { theme, toggleTheme } = useTheme();
  const showPortals = () => document.getElementById("lnd-portals")?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="min-h-screen bg-background font-almarai text-foreground">
      <div className="relative">
        <NdLandingHeader onLogin={onLogin} dark={theme === "dark"} onToggleTheme={toggleTheme} />
        <NdLandingHero onLogin={onLogin} onMore={showPortals} video={VIDEO_HERO} />
      </div>
      <NdLandingStats items={STATS} />

      <NdLandingSection>
        <div className="flex flex-col gap-24">
          <NdFeatureRow
            kicker="للطالب وولي الأمر"
            title="تابع رحلة حفظك خطوة بخطوة"
            desc="من أول حزب تحفظه حتى ختم القرآن، المنصة ترصد كل خطوة في مسيرتك. يرى ولي الأمر تقدم ابنه فور تسجيل المعلم."
            points={["خطة حفظ شخصية تناسب مستواك", "إشعارات الواجبات والمراجعة", "نقاط تحفيزية ومتجر مكافآت", "التواصل مع المعلم مباشرة"]}
            image={IMG_STUDY}
            imageAlt="طلاب يتعلمون القرآن"
            badge={{ icon: "ti-trending-up", text: "متابعة يومية" }}
          />
          <NdFeatureRow
            reverse
            kicker="للمعلم والإدارة"
            title="إدارة ذكية توفّر وقتك"
            desc="سجّل الحضور، أضف الواجبات، وأصدر التقارير بنقرات قليلة. المدير يرى كل شيء من لوحة تحكم واحدة شاملة."
            points={["تسجيل الحضور بكبسة واحدة", "تقارير أداء تلقائية", "مؤشرات KPI لكل حلقة", "إدارة عدة مساجد من مكان واحد"]}
            image={IMG_QURAN}
            imageAlt="القرآن الكريم"
            badge={{ icon: "ti-report-analytics", text: "تقارير فورية" }}
          />
        </div>
      </NdLandingSection>

      <NdLandingSection id="lnd-portals" tint>
        <NdSectionHead kicker="بوابات المنصة" title="كل مستخدم يجد ما يحتاجه" sub="أربع بوابات متخصصة، كل منها مصممة خصيصاً لاحتياجات مستخدمها" />
        <NdPortalFeatures items={PORTALS} onOpen={onLogin} />
      </NdLandingSection>

      <NdLandingSection>
        <NdSectionHead kicker="مسارات الحفظ" title="المسار المناسب لكل طالب" sub="يُحدَّد مسار الطالب تلقائياً بناءً على مستواه وهدفه" />
        <NdTracks items={MASARAT} />
      </NdLandingSection>

      <NdLandingSection tint>
        <NdSectionHead kicker="كيف تعمل المنصة" title="أربع خطوات للبداية" sub="من التسجيل إلى التقدم في كتاب الله" />
        <NdSteps items={HOW_IT_WORKS} />
      </NdLandingSection>

      <NdLandingSection>
        <NdSectionHead kicker="آراء المستخدمين" title="ماذا يقولون عن المنصة؟" />
        <NdTestimonials items={TESTIMONIALS} />
      </NdLandingSection>

      <div className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <NdCtaBanner onLogin={onLogin} />
      </div>
      <NdLandingFooter />
    </div>
  );
}
