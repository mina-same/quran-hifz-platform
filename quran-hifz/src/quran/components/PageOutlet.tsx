import { usePortal } from "../context/PortalContext";
import { PAGE_REGISTRY } from "../router/pageRegistry";
import { NdEmpty } from "@/redesign/components";

/** Renders the current page. The wrapper gives every page the same vertical
 *  rhythm between its top-level sections (cards, stat rows, alerts). */
export function PageOutlet() {
  const { portal, page } = usePortal();
  if (!portal) return null;
  const Page = PAGE_REGISTRY[portal][page];
  return (
    <div className="nd-page flex flex-col gap-5">
      {Page ? <Page /> : <NdEmpty icon="ti-tools">الصفحة قيد الإنشاء</NdEmpty>}
    </div>
  );
}
