import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import {
  useConversations,
  useMarkThreadRead,
  useMessageContacts,
  useSendInThread,
  useThread,
} from "../../api/messages";
import { AR_LOCALE, toAr } from "../../../lib/format";
import { cn } from "@/lib/utils";
import { NdButton, NdEmpty, NdInput, NdTextarea, Ti } from "@/redesign/components";

const MAX = 1000;

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("");
}

function timeLabel(iso: string) {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString(AR_LOCALE, { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString(AR_LOCALE, { day: "numeric", month: "short" });
}

/**
 * «الرسائل» for teachers and parents: two-way, one thread per person. A
 * teacher talks to the parents of their students, a parent to their
 * children's teachers — the server enforces who may write to whom.
 */
export function ConversationsPage() {
  const { user } = usePortal();
  const isTeacher = user?.role === "teacher";
  const [openId, setOpenId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const { data: rows = [], isLoading } = useConversations();
  const { data: contacts = [] } = useMessageContacts(picking);
  const { data: thread } = useThread(openId);
  const send = useSendInThread(openId);
  const markRead = useMarkThreadRead();

  useTopbar("ti-message", "الرسائل");

  const openRow = rows.find((r) => r.userId === openId);
  const openContact = contacts.find((c) => c.userId === openId);
  const openName = openRow?.name ?? openContact?.name ?? "";
  const unreadHere = openRow?.unread ?? 0;

  // Opening a thread with unread messages marks them read.
  useEffect(() => {
    if (openId && unreadHere > 0) markRead.mutate(openId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, unreadHere]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length, openId]);

  async function submit() {
    const body = draft.trim();
    if (!body || !openId) return;
    try {
      await send.mutateAsync(body);
      setDraft("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const filtered = contacts.filter(
    (c) => !q.trim() || c.name.includes(q.trim()) || c.subtitle.includes(q.trim()),
  );

  const rowCls = "flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-right transition-colors hover:bg-surface-2";
  const avatarCls = (system?: boolean) =>
    cn(
      "grid size-10 shrink-0 place-items-center rounded-full border text-sm font-extrabold",
      system ? "border-transparent bg-brand-soft text-lg text-brand" : "border-gold-300/80 bg-secondary text-gold-ink",
    );

  return (
    <div className="grid grid-cols-1 gap-5 lg:h-[calc(100vh-120px)] lg:min-h-[460px] lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className={cn("flex min-w-0 flex-col overflow-y-auto rounded-2xl border border-border bg-card p-2.5", openId && "hidden lg:flex")}>
        <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-border px-1 pt-1 pb-2.5">
          <b className="text-base font-extrabold">المحادثات</b>
          <NdButton
            size="sm"
            icon="ti-edit"
            onClick={() => {
              setPicking(true);
              setQ("");
            }}
          >
            رسالة جديدة
          </NdButton>
        </div>

        {picking && (
          <div className="flex flex-col">
            <div className="mb-1.5 flex gap-1.5">
              <NdInput
                className="min-w-0 flex-1"
                autoFocus
                placeholder={isTeacher ? "ابحث عن ولي أمر أو طالب…" : "ابحث عن معلم…"}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <NdButton
                variant="ghost"
                iconOnly
                icon="ti-x"
                className="size-11"
                onClick={() => setPicking(false)}
                aria-label="إغلاق"
              />
            </div>
            {filtered.length === 0 ? (
              <NdEmpty icon="ti-user-search">
                {isTeacher ? "لا يوجد أولياء أمور مرتبطون بطلابك" : "لا يوجد معلمون لأبنائك"}
              </NdEmpty>
            ) : (
              filtered.map((c) => (
                <button
                  key={c.userId}
                  type="button"
                  className={rowCls}
                  onClick={() => {
                    setOpenId(c.userId);
                    setPicking(false);
                  }}
                >
                  <span className={avatarCls()}>{initials(c.name)}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="truncate text-sm font-bold">{c.name}</b>
                    <span className="truncate text-xs text-muted-foreground">{c.subtitle}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        )}

        {!picking &&
          (isLoading ? (
            <p className="flex items-center justify-center gap-2 px-2 py-5 text-sm text-muted-foreground">
              <Ti name="ti-loader-2" className="animate-spin" /> جارٍ التحميل…
            </p>
          ) : rows.length === 0 ? (
            <NdEmpty icon="ti-messages">لا توجد محادثات بعد — ابدأ بـ «رسالة جديدة»</NdEmpty>
          ) : (
            rows.map((r) => (
              <button
                key={r.userId}
                type="button"
                aria-current={r.userId === openId ? "true" : undefined}
                className={cn(rowCls, r.userId === openId && "bg-brand-soft shadow-[inset_-3px_0_0_var(--primary)] hover:bg-brand-soft")}
                onClick={() => setOpenId(r.userId)}
              >
                <span className={avatarCls(r.role === "system")}>
                  {r.role === "system" ? <Ti name="ti-bell" /> : initials(r.name)}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-baseline justify-between gap-1.5">
                    <b className="min-w-0 truncate text-sm font-bold">{r.name}</b>
                    <time className="shrink-0 text-[11px] text-muted-foreground tabular-nums">{timeLabel(r.last.createdAt)}</time>
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {r.last.fromMe ? "أنت: " : ""}
                    {r.last.body}
                  </span>
                </span>
                {r.unread > 0 && (
                  <span className="inline-flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-extrabold text-primary-foreground tabular-nums">
                    {toAr(r.unread)}
                  </span>
                )}
              </button>
            ))
          ))}
      </aside>

      <section className={cn("flex min-h-[70vh] min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card lg:min-h-0", !openId && "hidden lg:flex")}>
        {!openId ? (
          <div className="m-auto">
            <NdEmpty icon="ti-messages">اختر محادثة أو ابدأ «رسالة جديدة»</NdEmpty>
          </div>
        ) : (
          <>
            <header className="flex items-center gap-3 border-b border-border px-4 py-3">
              <NdButton
                variant="ghost"
                iconOnly
                icon="ti-arrow-right"
                className="lg:hidden"
                onClick={() => setOpenId(null)}
                aria-label="رجوع"
              />
              <span className={avatarCls(openRow?.role === "system")}>
                {openRow?.role === "system" ? <Ti name="ti-bell" /> : initials(openName)}
              </span>
              <b className="min-w-0 truncate text-base font-extrabold">{openName}</b>
            </header>
            <div className="flex flex-1 flex-col gap-2 overflow-y-auto bg-background p-4">
              {(thread?.messages ?? []).map((m) => {
                const mine = String(m.sender) === user?.id;
                return (
                  <div
                    key={m._id}
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-7 lg:max-w-[72%]",
                      mine
                        ? "self-start rounded-br-md bg-primary text-primary-foreground"
                        : "self-end rounded-bl-md border border-border bg-surface-2",
                    )}
                  >
                    <p className="break-words whitespace-pre-wrap">{m.body}</p>
                    <time className="mt-0.5 block text-[10.5px] opacity-65 tabular-nums">{timeLabel(m.createdAt)}</time>
                  </div>
                );
              })}
              {thread && thread.messages.length === 0 && (
                <NdEmpty icon="ti-message">لا توجد رسائل بعد — اكتب أول رسالة</NdEmpty>
              )}
              <div ref={endRef} />
            </div>
            {thread && !thread.canReply ? (
              <p className="flex items-center justify-center gap-2 border-t border-border p-3 text-center text-[13px] text-muted-foreground">
                <Ti name="ti-lock" className="text-gold-ink" />{" "}
                {openRow?.role === "system"
                  ? "إشعارات تلقائية من النظام — لا يمكن الرد عليها"
                  : "لا يمكنك مراسلة هذا المستخدم حالياً"}
              </p>
            ) : (
              <div className="flex items-end gap-2 border-t border-border px-3 py-2.5">
                <NdTextarea
                  className="min-h-0 min-w-0 flex-1 resize-none"
                  rows={2}
                  maxLength={MAX}
                  placeholder="اكتب رسالتك…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                  aria-label="نص الرسالة"
                />
                <NdButton
                  iconOnly
                  className="size-11 shrink-0"
                  disabled={!draft.trim() || send.isPending}
                  onClick={submit}
                  aria-label="إرسال"
                >
                  <Ti name={send.isPending ? "ti-loader-2" : "ti-send"} className={cn("text-lg", send.isPending && "animate-spin")} />
                </NdButton>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
