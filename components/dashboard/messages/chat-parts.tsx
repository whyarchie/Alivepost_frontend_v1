"use client"

import { useQuery } from "@tanstack/react-query"
import { differenceInCalendarDays, format, isThisYear, isToday, isYesterday } from "date-fns"
import { Check, CheckCheck, FileText, Loader2, RefreshCw } from "lucide-react"
import { InitialsAvatar } from "@/components/dashboard/kit"
import { cn } from "@/lib/utils"
import { getChatAttachmentUrl, type ChatAttachment, type ChatMessage, type ChatThread } from "@/lib/api"

/* ─────────────────────────── Formatting ─────────────────────────── */

export function messagePreview(thread: ChatThread) {
  const message = thread.lastMessage
  if (!message) return "No messages yet"
  if (message.text) return message.text
  if (message.attachment?.mimeType === "application/pdf") return "PDF document"
  return "Image attachment"
}

/** Compact list timestamp: 10:21 AM · Yesterday · Mon · 12 Sep · 12 Sep 2025 */
export function listTimestamp(value: string) {
  const date = new Date(value)
  if (isToday(date)) return format(date, "h:mm a")
  if (isYesterday(date)) return "Yesterday"
  if (differenceInCalendarDays(new Date(), date) < 7) return format(date, "EEE")
  if (isThisYear(date)) return format(date, "d MMM")
  return format(date, "d MMM yyyy")
}

export function dayLabel(value: string) {
  const date = new Date(value)
  if (isToday(date)) return "Today"
  if (isYesterday(date)) return "Yesterday"
  return format(date, isThisYear(date) ? "EEEE, d MMMM" : "EEEE, d MMMM yyyy")
}

export function sameDay(a: string, b: string) {
  return format(new Date(a), "yyyy-MM-dd") === format(new Date(b), "yyyy-MM-dd")
}

/* ─────────────────────────── Thread list ─────────────────────────── */

export function ThreadRow({
  thread,
  active,
  onSelect,
}: {
  thread: ChatThread
  active: boolean
  onSelect: () => void
}) {
  const unread = thread.unreadCount > 0
  const lastFromHospital = thread.lastMessage?.senderRole === "HOSPITAL"
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? "true" : undefined}
      className={cn(
        "group relative flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors",
        active ? "bg-brand-mist ring-1 ring-inset ring-border" : "hover:bg-slate-50",
      )}
    >
      {active && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-brand-blue" />}
      <span className="relative">
        <InitialsAvatar name={thread.condition.patient.name} className="h-10 w-10 text-[13px]" />
        {unread && (
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-brand-blue ring-2 ring-white" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm text-foreground",
              unread ? "font-semibold" : "font-medium",
            )}
          >
            {thread.condition.patient.name}
          </span>
          <span
            className={cn(
              "shrink-0 text-[11px] tabular-nums",
              unread ? "font-medium text-brand-blue" : "text-muted-foreground",
            )}
          >
            {listTimestamp(thread.lastActivityAt)}
          </span>
        </span>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="truncate">{thread.condition.disease.name}</span>
          {!thread.writable && (
            <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-px text-[10px] font-medium text-slate-500">
              Ended
            </span>
          )}
        </span>
        <span className="mt-1 flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-[13px]",
              unread ? "font-medium text-foreground" : "text-muted-foreground",
              !thread.lastMessage && "italic text-slate-400",
            )}
          >
            {lastFromHospital && <span className="text-slate-400">You: </span>}
            {messagePreview(thread)}
          </span>
          {unread && (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-blue px-1.5 text-[10px] font-semibold text-white tabular-nums">
              {thread.unreadCount > 99 ? "99+" : thread.unreadCount}
            </span>
          )}
        </span>
      </span>
    </button>
  )
}

/* ─────────────────────────── Conversation ─────────────────────────── */

export function DaySeparator({ value }: { value: string }) {
  return (
    <div className="my-4 flex justify-center">
      <span className="rounded-full border border-border bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-500 shadow-[0_1px_2px_rgba(10,22,48,0.05)] backdrop-blur">
        {dayLabel(value)}
      </span>
    </div>
  )
}

function AttachmentBubble({ attachment, mine }: { attachment: ChatAttachment; mine: boolean }) {
  const urlQuery = useQuery({
    queryKey: ["chat-attachment-url", attachment.id],
    queryFn: () => getChatAttachmentUrl(attachment.id),
    staleTime: 4 * 60 * 1000,
  })
  const url = urlQuery.data?.data.downloadUrl
  const isImage = attachment.mimeType.startsWith("image/")
  const tile = mine
    ? "border-white/15 bg-white/10 hover:bg-white/15"
    : "border-border bg-slate-50 hover:bg-slate-100"

  if (urlQuery.isLoading) {
    return (
      <div className={cn("flex h-24 w-56 items-center justify-center rounded-xl border", tile)}>
        <Loader2 className="h-4 w-4 animate-spin opacity-70" />
      </div>
    )
  }
  if (!url) {
    return (
      <button
        type="button"
        className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors", tile)}
        onClick={() => void urlQuery.refetch()}
      >
        <RefreshCw className="h-3.5 w-3.5" /> Retry attachment
      </button>
    )
  }
  if (isImage) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl">
        {/* Signed object-storage URLs are intentionally rendered without Next image optimization. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={attachment.fileName}
          className="max-h-72 w-full max-w-xs object-cover transition-opacity hover:opacity-90"
        />
      </a>
    )
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn("flex min-w-56 items-center gap-3 rounded-xl border p-2.5 transition-colors", tile)}
    >
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
          mine ? "bg-white/15 text-white" : "bg-red-50 text-red-600",
        )}
      >
        <FileText className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{attachment.fileName}</span>
        <span className={cn("block text-xs", mine ? "text-white/60" : "text-muted-foreground")}>
          PDF · {(attachment.byteSize / 1024 / 1024).toFixed(1)} MB
        </span>
      </span>
    </a>
  )
}

export function MessageBubble({
  message,
  groupedWithPrevious,
}: {
  message: ChatMessage
  groupedWithPrevious: boolean
}) {
  const mine = message.senderRole === "HOSPITAL"
  const hasAttachmentOnly = Boolean(message.attachment && !message.text)
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start", groupedWithPrevious ? "mt-1" : "mt-3")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl text-[14px] leading-relaxed md:max-w-[68%]",
          hasAttachmentOnly ? "p-1.5" : "px-3.5 py-2",
          mine
            ? "bg-brand-navy text-white shadow-[0_4px_14px_-6px_rgba(10,22,48,0.45)]"
            : "border border-border bg-white text-foreground shadow-[0_1px_2px_rgba(10,22,48,0.05)]",
          // Tail corner on the sender's side; consecutive bubbles from the same sender read as one group.
          mine ? "rounded-br-md" : "rounded-bl-md",
          mine && groupedWithPrevious && "rounded-tr-md",
          !mine && groupedWithPrevious && "rounded-tl-md",
        )}
      >
        {message.attachment && (
          <div className={cn(message.text && "mb-1.5 -mx-2 -mt-0.5")}>
            <AttachmentBubble attachment={message.attachment} mine={mine} />
          </div>
        )}
        {message.text && <p className="whitespace-pre-wrap break-words">{message.text}</p>}
        <div
          className={cn(
            "flex items-center justify-end gap-1 text-[10.5px] tabular-nums",
            hasAttachmentOnly ? "px-1.5 pb-0.5 pt-1" : "mt-0.5",
            mine ? "text-white/60" : "text-slate-400",
          )}
        >
          <span>{format(new Date(message.createdAt), "h:mm a")}</span>
          {mine &&
            (message.readAt ? (
              <CheckCheck className="h-3.5 w-3.5 text-sky-300" aria-label="Read" />
            ) : (
              <Check className="h-3.5 w-3.5" aria-label="Sent" />
            ))}
        </div>
      </div>
    </div>
  )
}
