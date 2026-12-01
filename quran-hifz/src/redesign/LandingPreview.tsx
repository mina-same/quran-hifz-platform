import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import {
  NdAppPromo,
  NdFaq,
  NdNewsCards,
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
} from "./components";

/* Same content as the live pages/LandingPage.tsx, in the new brand. */
const STATS = [
  { num: 200, label: "طالب مسجّل", icon: "ti-users" },
  { num: 15, label: "حلقة نشطة", icon: "ti-school" },
  { num: 12, label: "معلم متخصص", icon: "ti-chalkboard" },
  { num: 5, label: "مسجد شريك", icon: "ti-building-arch" },
];

const PORTALS = [
  { icon: "ti-book-2", title: "بوابة الطالب", features: ["خطة الحفظ الشخصية", "سجل الحضور والغياب", "الواجبات والمراجعة", "جدول الحلقة", "نقاطي ومتجر المكافآت", "الرسائل مع المعلم"] },
  { icon: "ti-chalkboard", title: "بوابة المعلم", features: ["إدارة حلقاتي وطلابي", "تسجيل الحضور اليومي", "تسجيل دروس الحلقة", "واجبات الحلقة والتقييم", "الخطط الفردية للطلاب", "تقارير الأداء"] },
  { icon: "ti-layout-dashboard", title: "بوابة الإدارة", features: ["لوحة تحكم شاملة", "إدارة الطلاب والمعلمين", "إدارة الحلقات والمساجد", "المسارات", "مؤشرات الأداء", "تقارير وإحصائيات"] },
  { icon: "ti-user-heart", title: "بوابة ولي الأمر", features: ["مسيرة الحفظ لابني", "الدروس المسجّلة", "متابعة الواجبات", "سجل الحضور", "الرسائل مع المعلم"] },
];

const TRACKS = [
  { name: "حفظ كامل", desc: "ختم القرآن الكريم كاملاً ٣٠ جزءاً", icon: "ti-star", juz: 30 },
  { name: "عشرون جزءاً", desc: "حفظ الجزء الأول حتى العشرين", icon: "ti-bookmark", juz: 20 },
  { name: "عشرة أجزاء", desc: "للساعين إلى حفظ عشرة أجزاء", icon: "ti-book", juz: 10 },
  { name: "خمسة أجزاء", desc: "مسار المبتدئين وصغار السن", icon: "ti-seedling", juz: 5 },
];

const STEPS = [
  { title: "تسجيل الطالب", desc: "يسجّل المدير الطالب ويحدد المسار المناسب لمستواه", icon: "ti-user-plus" },
  { title: "ربط الحلقة", desc: "يُعيَّن الطالب في حلقته ومسجده ويرتبط بمعلمه", icon: "ti-link" },
  { title: "المتابعة اليومية", desc: "يسجّل المعلم الحضور والواجبات، ويتابع ولي الأمر من بوابته", icon: "ti-calendar-check" },
  { title: "التقييم والتقدم", desc: "نقاط تحفيزية وتقارير دورية تُظهر تقدم كل طالب", icon: "ti-trophy" },
];

const TESTIMONIALS = [
  { name: "أحمد عبدالله السهلي", role: "ولي أمر طالب", quote: "أرى تقدّم ابني يومياً من جوالي دون الحاجة للتواصل المستمر مع المعلم." },
  { name: "الشيخ نصر محمد", role: "معلم قرآن، حلقة النور", quote: "وفّرت عليّ ساعات في تسجيل الحضور وإعداد التقارير، فصار وقتي للتعليم." },
  { name: "عبدالله خالد", role: "طالب، مسار حفظ كامل", quote: "نقاط المكافآت حفّزتني يوماً بعد يوم. وصلت للجزء العشرين بفضل الله." },
];

const IMG_A = "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=900&q=80&auto=format";
const IMG_B = "https://images.unsplash.com/photo-1585036156171-384164a8c675?w=900&q=80&auto=format";
const NEWS = [
  { title: "انطلاق الدورة الصيفية المكثفة لحفظ القرآن الكريم", date: "١٥ ربيع الأول ١٤٤٨ هـ", tag: "إعلان", image: IMG_B, excerpt: "يسر الجمعية الإعلان عن بدء التسجيل في الدورة الصيفية المكثفة للطلاب والطالبات." },
  { title: "الحفل الختامي لتكريم حفظة كتاب الله", date: "٢٠ صفر ١٤٤٨ هـ", tag: "فعالية", image: IMG_A, excerpt: "" },
  { title: "تحديث جديد: تسجيل التسميع بالصوت من التطبيق", date: "٣ صفر ١٤٤٨ هـ", tag: "المنصة", image: IMG_B, excerpt: "" },
];
const FAQ = [
  { q: "كيف أحصل على حساب في المنصة؟", a: "يُنشئ مشرف الحلقة أو إدارة الجمعية حساب الطالب وولي الأمر، وتصلكم بيانات الدخول برسالة نصية." },
  { q: "هل يمكن لولي الأمر متابعة أكثر من ابن؟", a: "نعم، يظهر كل الأبناء في بوابة ولي الأمر ويمكن التبديل بينهم من أعلى الصفحة." },
  { q: "نسيت كلمة المرور، ماذا أفعل؟", a: "اضغط «نسيت كلمة المرور؟» في صفحة الدخول وسيصلك رمز لإعادة تعيينها." },
  { q: "هل المنصة مجانية؟", a: "نعم، المنصة مقدمة مجاناً لطلاب حلقات الجمعية وأولياء أمورهم ومعلميهم." },
];
const APP_POINTS = [
  { icon: "ti-bell-ringing", text: "إشعار فوري عند الحضور والتقييم" },
  { icon: "ti-microphone", text: "تسجيل التسميع بالصوت وإرساله للمعلم" },
  { icon: "ti-chart-line", text: "تقدم الحفظ والنقاط في شاشة واحدة" },
];

export function LandingPreview() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);
  const login = () => { window.location.href = "/components/login"; };
  const more = () => document.getElementById("portals")?.scrollIntoView({ behavior: "smooth" });

  return (
    <div dir="rtl" lang="ar" className="nd-root min-h-screen bg-background font-almarai text-foreground">
      <Toaster position="top-center" dir="rtl" />
      <div className="relative">
        <NdLandingHeader onLogin={login} dark={dark} onToggleTheme={() => setDark((d) => !d)} />
        <NdLandingHero onLogin={login} onMore={more} />
      </div>
      <NdLandingStats items={STATS} />

      <NdLandingSection>
        <div className="flex flex-col gap-24">
          <NdFeatureRow
            kicker="للطالب وولي الأمر"
            title="تابع رحلة حفظك خطوة بخطوة"
            desc="من أول حزب تحفظه حتى ختم القرآن، ترصد المنصة كل خطوة في مسيرتك، ويرى ولي الأمر تقدم ابنه فور تسجيل المعلم."
            points={["خطة حفظ تناسب مستواك", "إشعارات الواجبات والمراجعة", "نقاط تحفيزية ومتجر مكافآت", "تواصل مباشر مع المعلم"]}
            image="https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=900&q=80&auto=format"
            imageAlt="طلاب في حلقة تحفيظ"
            badge={{ icon: "ti-trending-up", text: "متابعة يومية" }}
          />
          <NdFeatureRow
            reverse
            kicker="للمعلم والإدارة"
            title="إدارة أسهل توفّر وقتك"
            desc="سجّل الحضور وأضف الواجبات وأصدر التقارير بنقرات قليلة، ويرى المدير كل الحلقات من لوحة تحكم واحدة."
            points={["تسجيل الحضور بنقرة", "تقارير أداء تلقائية", "مؤشرات أداء لكل حلقة", "إدارة عدة مساجد من مكان واحد"]}
            image="https://images.unsplash.com/photo-1585036156171-384164a8c675?w=900&q=80&auto=format"
            imageAlt="مصحف مفتوح"
            badge={{ icon: "ti-report-analytics", text: "تقارير فورية" }}
          />
        </div>
      </NdLandingSection>

      <NdLandingSection id="portals" tint>
        <NdSectionHead kicker="بوابات المنصة" title="لكل مستخدم بوابته" sub="أربع بوابات، كل واحدة مصممة لاحتياجات من يستخدمها." />
        <NdPortalFeatures items={PORTALS} onOpen={login} />
      </NdLandingSection>

      <NdLandingSection>
        <NdSectionHead kicker="مسارات الحفظ" title="المسار المناسب لكل طالب" sub="يُحدَّد مسار الطالب بحسب مستواه وهدفه." />
        <NdTracks items={TRACKS} />
      </NdLandingSection>

      <NdLandingSection tint>
        <NdSectionHead kicker="كيف تعمل المنصة" title="أربع خطوات للبداية" />
        <NdSteps items={STEPS} />
      </NdLandingSection>

      <NdLandingSection>
        <NdAppPromo points={APP_POINTS} />
      </NdLandingSection>

      <NdLandingSection tint>
        <NdSectionHead kicker="أخبار الجمعية" title="آخر الإعلانات والفعاليات" />
        <NdNewsCards items={NEWS} />
      </NdLandingSection>

      <NdLandingSection>
        <NdSectionHead kicker="آراء المستخدمين" title="ماذا يقولون عن المنصة" />
        <NdTestimonials items={TESTIMONIALS} />
      </NdLandingSection>

      <NdLandingSection tint>
        <NdSectionHead kicker="الأسئلة الشائعة" title="إجابات سريعة" />
        <div className="mx-auto max-w-3xl"><NdFaq items={FAQ} /></div>
      </NdLandingSection>

      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <NdCtaBanner onLogin={login} />
      </div>
      <NdLandingFooter />
    </div>
  );
}
