import { usePortal } from "../context/PortalContext";
import { PORTALS } from "../config/portals";
import { useTheme } from "../context/ThemeContext";
import type { GenderScope } from "../lib/genderScope";
import { NdSelect, NdSidebar } from "@/redesign/components";
import { useWhatsNewSeen } from "../pages/admin/dashboard/tour/seen";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

/** Sidebar contents — new design. Data and actions are the same as before. */
function SidebarBody() {
  const { portal, page, user, showPage, logout, genderScope, setGenderScope } = usePortal();
  const { theme, toggleTheme } = useTheme();
  const tourSeen = useWhatsNewSeen(user?.id);
  if (!portal) return null;
  const cfg = PORTALS[portal];
  // «جديد» dot on the draft center until the admin has seen «ما الجديد».
  const nav =
    portal === "admin" && !tourSeen
      ? cfg.nav.map((g) => ({ ...g, items: g.items.map((it) => (it.id === "drafts" ? { ...it, dot: true } : it)) }))
      : cfg.nav;

  return (
    <NdSidebar
      className="h-full w-full"
      nav={nav}
      active={page}
      onSelect={showPage}
      portalBadge={cfg.badge}
      user={{ name: user?.name ?? cfg.user.name, role: cfg.user.role }}
      dark={theme === "dark"}
      onToggleTheme={toggleTheme}
      onLogout={logout}
      topSlot={
        portal === "admin" ? (
          <label className="flex items-center gap-3 text-xs font-bold text-gold-300/80">
            النطاق
            <span className="flex-1 [&_button]:h-9 [&_button]:border-gold-400/25 [&_button]:bg-white/5 [&_button]:text-gold-50">
              <NdSelect
                value={genderScope}
                onChange={(v) => setGenderScope(v as GenderScope)}
                options={[
                  { value: "all", label: "الكل" },
                  { value: "male", label: "بنين" },
                  { value: "female", label: "بنات" },
                ]}
              />
            </span>
          </label>
        ) : undefined
      }
    />
  );
}

/** Fixed sidebar on desktop (md and up); slide-in drawer on phones, driven by the same open state as before. */
export function Sidebar() {
  const { isSidebarOpen, closeSidebar } = usePortal();
  return (
    <>
      <div className="sticky top-0 hidden h-[100svh] w-[248px] shrink-0 md:block xl:w-[264px]">
        <SidebarBody />
      </div>
      <Sheet open={isSidebarOpen} onOpenChange={(o) => !o && closeSidebar()}>
        <SheetContent side="right" className="w-[284px] max-w-[85vw] border-0 p-0 md:hidden [&>button:last-child]:hidden">
          <SheetTitle className="sr-only">القائمة الرئيسية</SheetTitle>
          <SheetDescription className="sr-only">التنقل بين صفحات البوابة</SheetDescription>
          <SidebarBody />
        </SheetContent>
      </Sheet>
    </>
  );
}
