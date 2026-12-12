import { usePortal, useTopbarValue } from "../context/PortalContext";
import { PORTALS } from "../config/portals";
import { ParentChildSwitch } from "./ParentChildSwitch";
import { NdTopbar, Ti } from "@/redesign/components";

/** Page header — new design. Title, icon and actions still come from each page via the topbar context. */
export function Topbar() {
  const { toggleSidebar, portal } = usePortal();
  const topbar = useTopbarValue();
  return (
    <NdTopbar
      className="sticky top-0 z-20"
      title={topbar.title}
      icon={topbar.icon}
      crumb={portal ? PORTALS[portal].badge : undefined}
      leading={
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="القائمة"
          data-tour="menu"
          className="grid size-10 shrink-0 place-items-center rounded-xl text-xl text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground md:hidden"
        >
          <Ti name="ti-menu-2" />
        </button>
      }
      actions={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {portal === "parent" && <ParentChildSwitch />}
          {topbar.actions}
        </div>
      }
    />
  );
}
