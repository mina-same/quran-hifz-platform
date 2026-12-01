import { useParentChildren } from "../api/parent";
import { useParentContext } from "../context/ParentContext";
import { NdCombobox, NdSelect } from "@/redesign/components";

/** Header dropdown on every parent page: switch between children directly.
 *  Hidden for a single-child parent. */
export function ParentChildSwitch() {
  const { data: children = [] } = useParentChildren();
  const { activeChild, setActiveChild } = useParentContext();
  if (children.length < 2) return null;
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <i className="ti ti-users" aria-hidden="true" />
      {(() => {
        const options = children.map((c) => ({ value: c._id, label: c.name }));
        const onChange = (v: string) => {
          const next = children.find((c) => c._id === v);
          if (next) setActiveChild(next);
        };
        return options.length <= 7 ? (
          <NdSelect className="w-auto max-w-[180px] gap-2 text-foreground" value={activeChild?._id ?? ""} onChange={onChange} options={options} aria-label="تغيير الابن" />
        ) : (
          <NdCombobox className="w-auto max-w-[180px] text-foreground" value={activeChild?._id ?? ""} onChange={onChange} options={options} aria-label="تغيير الابن" />
        );
      })()}
    </div>
  );
}
