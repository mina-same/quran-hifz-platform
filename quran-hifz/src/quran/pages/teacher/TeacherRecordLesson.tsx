import { useEffect } from "react";
import { useSetTopbar } from "../../context/PortalContext";
import { Card } from "../../components/common/Card";
import { NdEmpty } from "@/redesign/components";

export function TeacherRecordLesson() {
  const setTopbar = useSetTopbar();

  useEffect(() => {
    setTopbar({ icon: "ti-player-record", title: "سجّل درس الحلقة" });
  }, [setTopbar]);

  return (
    <Card>
      <NdEmpty icon="ti-player-record">
        <b className="block text-lg font-bold text-foreground">قريباً</b>
        <span className="mt-1 block">ميزة تسجيل دروس الحلقة الصوتية قيد التطوير حالياً.</span>
      </NdEmpty>
    </Card>
  );
}
