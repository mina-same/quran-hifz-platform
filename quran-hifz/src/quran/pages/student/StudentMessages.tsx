import { useState, type ReactNode } from "react";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { SkeletonList } from "../../components/common/Skeleton";
import { useMessages, useMarkRead, useSendNoteToSupervisors } from "../../api/messages";
import { AR_LOCALE, toAr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NdBadge, NdButton, NdEmpty, NdTextarea } from "@/redesign/components";

export function StudentMessages() {
  return <MessagesInbox compose={<NoteToSupervisors />} />;
}

/** Received-messages list keyed by recipient = current user. Reused as the
 *  admin/supervisor inbox (no compose box there). */
export function MessagesInbox({ compose }: { compose?: ReactNode }) {
  const { data: messages = [], isLoading } = useMessages();
  const markRead = useMarkRead();

  useTopbar("ti-message", "الرسائل");
  const unread = messages.filter((m) => !m.readAt).length;

  if (isLoading) {
    return (
      <>
        {compose}
        <Card>
          <SkeletonList rows={5} avatar={true} />
        </Card>
      </>
    );
  }

  return (
    <>
    {compose}
    <Card
      icon="ti-inbox"
      title="الرسائل الواردة"
      headerExtra={
        unread > 0 && <NdBadge tone="brand">{toAr(unread)} جديدة</NdBadge>
      }
    >
      {messages.length === 0 && (
        <NdEmpty icon="ti-message">
          لا توجد رسائل بعد. تظهر هنا الرسائل والملاحظات المرسلة إليك.
        </NdEmpty>
      )}
      {messages.length > 0 && (
        <ul className="-mx-2 flex flex-col">
          {messages.map((msg) => (
            <li
              key={msg._id}
              onClick={() => { if (!msg.readAt) markRead.mutate(msg._id); }}
              className={cn(
                "flex gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2",
                msg.readAt ? "cursor-default opacity-85" : "cursor-pointer",
              )}
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-full text-sm font-extrabold",
                  msg.readAt ? "bg-surface-2 text-muted-foreground" : "border border-gold-300/80 bg-secondary text-gold-ink",
                )}
              >
                {msg.senderInitials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="mb-0.5 flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="min-w-0 truncate text-sm font-bold">{msg.senderName}</span>
                  <time className="text-xs text-muted-foreground tabular-nums">
                    {new Date(msg.createdAt).toLocaleDateString(AR_LOCALE)}
                  </time>
                </div>
                <p className="text-[13px] leading-6 break-words whitespace-pre-wrap text-muted-foreground">{msg.body}</p>
                {!msg.readAt && (
                  <div className="mt-1.5">
                    <NdBadge tone="brand">جديد</NdBadge>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
    </>
  );
}

const NOTE_MAX = 1000;

function NoteToSupervisors() {
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const send = useSendNoteToSupervisors();
  const trimmed = body.trim();

  const submit = async () => {
    if (!trimmed || send.isPending) return;
    setStatus(null);
    try {
      await send.mutateAsync(trimmed);
      setBody("");
      setStatus({ tone: "success", text: "تم إرسال ملاحظتك للمشرف" });
    } catch (e) {
      setStatus({ tone: "danger", text: (e as Error).message || "تعذر إرسال الملاحظة" });
    }
  };

  return (
    <Card title="إرسال ملاحظة للمشرف" icon="ti-send">
      <NdTextarea
        rows={3}
        maxLength={NOTE_MAX}
        placeholder="اكتب ملاحظتك هنا..."
        value={body}
        onChange={(e) => { setBody(e.target.value); if (status) setStatus(null); }}
        aria-label="إرسال ملاحظة للمشرف"
        className="w-full resize-y"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground tabular-nums">
          {toAr(body.length)} / {toAr(NOTE_MAX)}
        </span>
        <NdButton icon="ti-send" onClick={submit} disabled={!trimmed || send.isPending}>
          {send.isPending ? "جارٍ الإرسال..." : "إرسال"}
        </NdButton>
      </div>
      {status && <div className="mt-3"><Alert tone={status.tone}>{status.text}</Alert></div>}
    </Card>
  );
}
