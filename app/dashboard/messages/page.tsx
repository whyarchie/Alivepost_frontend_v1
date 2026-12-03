"use client"

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react"
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { io, type Socket } from "socket.io-client"
import {
  AlertTriangle,
  ArrowLeft,
  FileText,
  ImageIcon,
  Inbox,
  Loader2,
  LockKeyhole,
  MessageSquareText,
  Paperclip,
  Search,
  SendHorizontal,
  ShieldCheck,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { EmptyState, InitialsAvatar, PageHeader, StatusPill, toneForStatus } from "@/components/dashboard/kit"
import { DaySeparator, MessageBubble, ThreadRow, sameDay } from "@/components/dashboard/messages/chat-parts"
import {
  createChatAttachmentUpload,
  getChatMessages,
  getChatSocketToken,
  getChatThreads,
  markChatRead,
  putChatAttachment,
  sendChatMessage,
} from "@/lib/api"

const ALLOWED_FILE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
])
const MAX_FILE_BYTES = 10 * 1024 * 1024

export default function MessagesPage() {
  const queryClient = useQueryClient()
  const socketRef = useRef<Socket | null>(null)
  const threadIdsRef = useRef<number[]>([])
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [selectedConditionId, setSelectedConditionId] = useState<number | null>(null)
  const [search, setSearch] = useState("")
  const [text, setText] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  const threadsQuery = useInfiniteQuery({
    queryKey: ["chat-threads"],
    queryFn: ({ pageParam }: { pageParam: number | undefined }) => getChatThreads(pageParam, 30),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page) => page.data.nextCursor ?? undefined,
  })
  const threads = useMemo(
    () => threadsQuery.data?.pages.flatMap((page) => page.data.threads) ?? [],
    [threadsQuery.data],
  )
  const filteredThreads = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return threads
    return threads.filter((thread) =>
      [
        thread.condition.patient.name,
        thread.condition.patient.mobileNumber,
        thread.condition.disease.name,
        thread.condition.HospitalPatientId || "",
      ].some((value) => value.toLowerCase().includes(query)),
    )
  }, [search, threads])
  const selectedThread = threads.find((thread) => thread.conditionId === selectedConditionId) ?? null
  const totalUnread = threads.reduce((sum, thread) => sum + thread.unreadCount, 0)

  useEffect(() => {
    threadIdsRef.current = threads.map((thread) => thread.conditionId)
  }, [threads])

  // Auto-open the most recent conversation on desktop only. On mobile the list and the
  // conversation are separate screens, so auto-selecting would make "Back" bounce straight
  // back into the first thread.
  useEffect(() => {
    if (
      selectedConditionId === null &&
      threads[0] &&
      window.matchMedia("(min-width: 768px)").matches
    ) {
      setSelectedConditionId(threads[0].conditionId)
    }
  }, [selectedConditionId, threads])

  const messagesQuery = useInfiniteQuery({
    queryKey: ["chat-messages", selectedConditionId],
    queryFn: ({ pageParam }: { pageParam: number | undefined }) =>
      getChatMessages(selectedConditionId!, pageParam, 50),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page) => page.data.nextCursor ?? undefined,
    enabled: selectedConditionId !== null,
  })
  const messages = useMemo(
    () =>
      messagesQuery.data?.pages
        .slice()
        .reverse()
        .flatMap((page) => page.data.messages) ?? [],
    [messagesQuery.data],
  )

  const socketTokenQuery = useQuery({
    queryKey: ["chat-socket-token"],
    queryFn: getChatSocketToken,
    staleTime: 4 * 60 * 1000,
    refetchInterval: 4 * 60 * 1000,
  })

  useEffect(() => {
    const token = socketTokenQuery.data?.data.token
    if (!token) return
    const socketUrl = process.env.NEXT_PUBLIC_BACKEND_URL || window.location.origin
    const socket = io(socketUrl, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      withCredentials: true,
      auth: { token },
    })
    socketRef.current = socket
    socket.on("connect", () => {
      threadIdsRef.current.forEach((conditionId) => socket.emit("chat:join", { conditionId }))
    })
    socket.on("connect_error", (error) => console.warn("Chat connection failed", error.message))
    socket.on("message:new", (event: { conditionId: number }) => {
      void queryClient.invalidateQueries({ queryKey: ["chat-threads"] })
      void queryClient.invalidateQueries({ queryKey: ["chat-messages", event.conditionId] })
    })
    socket.on("thread:updated", () => {
      void queryClient.invalidateQueries({ queryKey: ["chat-threads"] })
    })
    socket.on("thread:read", (event: { conditionId: number }) => {
      void queryClient.invalidateQueries({ queryKey: ["chat-messages", event.conditionId] })
    })
    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [queryClient, socketTokenQuery.data?.data.token])

  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return
    threads.forEach((thread) => socket.emit("chat:join", { conditionId: thread.conditionId }))
  }, [threads, socketTokenQuery.data?.data.token])

  const readMutation = useMutation({
    mutationFn: ({ conditionId, messageId }: { conditionId: number; messageId: number }) =>
      markChatRead(conditionId, messageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["chat-threads"] })
    },
  })

  useEffect(() => {
    const lastMessage = messages.at(-1)
    if (
      selectedThread &&
      selectedThread.unreadCount > 0 &&
      lastMessage &&
      !readMutation.isPending
    ) {
      readMutation.mutate({
        conditionId: selectedThread.conditionId,
        messageId: lastMessage.id,
      })
    }
  }, [messages, readMutation.isPending, selectedThread?.conditionId, selectedThread?.unreadCount])

  // Keep the conversation pinned to the newest message. Opening a thread jumps instantly;
  // new messages in the open thread scroll smoothly. Content that grows later (images,
  // attachment links resolving) re-pins the view unless the user has scrolled up.
  const pinnedRef = useRef(true)
  const scrolledThreadRef = useRef<number | null>(null)
  const lastMessageId = messages.at(-1)?.id
  const getViewport = () =>
    bottomRef.current?.closest<HTMLElement>("[data-slot=scroll-area-viewport]") ?? null

  useEffect(() => {
    if (lastMessageId === undefined) return
    const viewport = getViewport()
    if (!viewport) return
    const switched = scrolledThreadRef.current !== selectedConditionId
    scrolledThreadRef.current = selectedConditionId
    pinnedRef.current = true
    viewport.scrollTo({ top: viewport.scrollHeight, behavior: switched ? "auto" : "smooth" })
  }, [lastMessageId])

  useEffect(() => {
    const viewport = getViewport()
    const content = bottomRef.current?.parentElement
    if (!viewport || !content) return
    const onScroll = () => {
      pinnedRef.current = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 160
    }
    const observer = new ResizeObserver(() => {
      if (pinnedRef.current) viewport.scrollTop = viewport.scrollHeight
    })
    viewport.addEventListener("scroll", onScroll, { passive: true })
    observer.observe(content)
    return () => {
      viewport.removeEventListener("scroll", onScroll)
      observer.disconnect()
    }
  }, [selectedConditionId])

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!selectedThread) throw new Error("Select a conversation")
      let attachmentId: string | undefined
      if (file) {
        setUploadProgress(0)
        const presigned = await createChatAttachmentUpload(selectedThread.conditionId, file)
        await putChatAttachment(
          presigned.data.uploadUrl,
          file,
          presigned.data.requiredHeaders,
          setUploadProgress,
        )
        attachmentId = presigned.data.attachmentId
      }
      return sendChatMessage(selectedThread.conditionId, {
        clientMessageId: crypto.randomUUID(),
        text: text.trim() || undefined,
        attachmentId,
      })
    },
    onSuccess: () => {
      setText("")
      setFile(null)
      setUploadProgress(null)
      if (fileInputRef.current) fileInputRef.current.value = ""
      void queryClient.invalidateQueries({ queryKey: ["chat-threads"] })
      void queryClient.invalidateQueries({ queryKey: ["chat-messages", selectedConditionId] })
    },
    onError: (error: Error) => {
      setUploadProgress(null)
      toast.error("Message not sent", { description: error.message })
    },
  })

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0]
    if (!nextFile) return
    if (!ALLOWED_FILE_TYPES.has(nextFile.type)) {
      toast.error("Choose a JPG, PNG, WEBP, or PDF file")
      event.target.value = ""
      return
    }
    if (nextFile.size > MAX_FILE_BYTES) {
      toast.error("Attachments must be 10 MB or smaller")
      event.target.value = ""
      return
    }
    setFile(nextFile)
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      if ((text.trim() || file) && !sendMutation.isPending) sendMutation.mutate()
    }
  }

  const chatFrame =
    "flex h-[calc(100svh-var(--header-height))] min-h-[520px] flex-col gap-5 px-4 py-5 md:h-[calc(100svh-var(--header-height)-1rem)] md:px-8 md:py-6"

  if (threadsQuery.isError) {
    return (
      <div className={chatFrame}>
        <PageHeader title="Messages" description="Secure conversations for each patient condition" />
        <EmptyState
          icon={AlertTriangle}
          title="Could not load messages"
          description={(threadsQuery.error as Error).message}
          action={<Button onClick={() => void threadsQuery.refetch()}>Try again</Button>}
          className="flex-1"
        />
      </div>
    )
  }

  const canSend = Boolean(text.trim() || file) && !sendMutation.isPending

  return (
    <div className={chatFrame}>
      <PageHeader
        title="Messages"
        description="Secure conversations for each patient condition"
        className={cn(selectedThread && "hidden md:flex")}
        actions={
          totalUnread > 0 ? (
            <StatusPill tone="info">{totalUnread} unread</StatusPill>
          ) : threads.length > 0 ? (
            <StatusPill tone="success">All caught up</StatusPill>
          ) : null
        }
      />

      <div className="grid min-h-0 flex-1 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(10,22,48,0.04)] md:grid-cols-[320px_minmax(0,1fr)] lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* ───────────── Conversation list ───────────── */}
        <section
          aria-label="Conversations"
          className={cn("min-h-0 flex-col border-border md:flex md:border-r", selectedThread ? "hidden" : "flex")}
        >
          <div className="space-y-3 border-b border-border p-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[13px] font-semibold text-foreground">Inbox</h2>
              <span className="text-xs tabular-nums text-muted-foreground">
                {threadsQuery.isLoading ? "…" : `${threads.length}${threadsQuery.hasNextPage ? "+" : ""} conversations`}
              </span>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search patient, condition, ID"
                className="h-9 rounded-xl bg-slate-50 pl-9 shadow-none focus-visible:bg-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          <ScrollArea className="min-h-0 flex-1">
            {threadsQuery.isLoading ? (
              <div className="space-y-1 p-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 px-3 py-3">
                    <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-slate-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-mist text-brand-blue ring-1 ring-border">
                  {search ? <Search className="h-5 w-5" /> : <Inbox className="h-5 w-5" />}
                </span>
                <p className="mt-3 text-sm font-medium text-foreground">
                  {search ? "No matching conversations" : "No conversations yet"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {search ? "Try a different name, condition or ID." : "Enrolled patients will appear here."}
                </p>
              </div>
            ) : (
              <div className="space-y-0.5 p-2">
                {filteredThreads.map((thread) => (
                  <ThreadRow
                    key={thread.id}
                    thread={thread}
                    active={selectedConditionId === thread.conditionId}
                    onSelect={() => setSelectedConditionId(thread.conditionId)}
                  />
                ))}
                {threadsQuery.hasNextPage && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-1 w-full text-muted-foreground"
                    onClick={() => void threadsQuery.fetchNextPage()}
                    disabled={threadsQuery.isFetchingNextPage}
                  >
                    {threadsQuery.isFetchingNextPage ? <Loader2 className="h-4 w-4 animate-spin" /> : "Load more conversations"}
                  </Button>
                )}
              </div>
            )}
          </ScrollArea>
        </section>

        {/* ───────────── Conversation pane ───────────── */}
        <section
          aria-label="Conversation"
          className={cn("min-h-0 flex-col bg-[#F7F9FC]", selectedThread ? "flex" : "hidden md:flex")}
        >
          {!selectedThread ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-brand-blue shadow-sm ring-1 ring-border">
                <MessageSquareText className="h-6 w-6" />
              </span>
              <p className="mt-4 font-display text-lg font-semibold tracking-tight text-foreground">
                {threadsQuery.isLoading ? "Loading conversations…" : "Select a conversation"}
              </p>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                Choose a patient from the inbox to view their care messages and reply.
              </p>
            </div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b border-border bg-white px-3 py-3 md:px-5">
                <Button
                  variant="ghost"
                  size="icon"
                  className="-ml-1 h-9 w-9 shrink-0 md:hidden"
                  onClick={() => setSelectedConditionId(null)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                <InitialsAvatar name={selectedThread.condition.patient.name} className="h-10 w-10 text-[13px]" />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-[15px] font-semibold leading-tight text-foreground">
                    {selectedThread.condition.patient.name}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {selectedThread.condition.disease.name}
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span className="tabular-nums">{selectedThread.condition.patient.mobileNumber}</span>
                    {selectedThread.condition.HospitalPatientId && (
                      <>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="tabular-nums">ID {selectedThread.condition.HospitalPatientId}</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {selectedThread.writable ? (
                    <StatusPill
                      tone={toneForStatus(selectedThread.condition.status)}
                      className="hidden capitalize sm:inline-flex"
                    >
                      {selectedThread.condition.status.toLowerCase().replace(/_/g, " ")}
                    </StatusPill>
                  ) : (
                    <StatusPill tone="neutral">
                      <LockKeyhole className="-ml-0.5 h-3 w-3" /> Read only
                    </StatusPill>
                  )}
                </div>
              </header>

              <ScrollArea className="min-h-0 flex-1">
                <div className="mx-auto flex max-w-3xl flex-col px-4 pb-4 pt-4 md:px-6">
                  <div className="mx-auto mb-4 flex max-w-md items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-left text-xs text-amber-800">
                    <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" />
                    <span>This chat is for care communication and is not monitored as an emergency service.</span>
                  </div>
                  {messagesQuery.hasNextPage && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mx-auto mb-2 h-7 rounded-full bg-white text-xs"
                      onClick={() => void messagesQuery.fetchNextPage()}
                      disabled={messagesQuery.isFetchingNextPage}
                    >
                      {messagesQuery.isFetchingNextPage && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                      Load older messages
                    </Button>
                  )}
                  {messagesQuery.isLoading ? (
                    <div className="flex flex-col gap-3 py-4">
                      {["w-48 self-start", "w-64 self-end", "w-40 self-start", "w-56 self-end"].map((c) => (
                        <div key={c} className={cn("h-12 animate-pulse rounded-2xl bg-slate-200/60", c)} />
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="my-12 flex flex-col items-center text-center">
                      <InitialsAvatar name={selectedThread.condition.patient.name} className="h-12 w-12 text-sm" />
                      <p className="mt-3 text-sm font-medium text-foreground">No messages yet</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {selectedThread.writable
                          ? "Start the conversation with this patient."
                          : "No messages were exchanged during this care period."}
                      </p>
                    </div>
                  ) : (
                    messages.map((message, index) => {
                      const previous = messages[index - 1]
                      const showDate = !previous || !sameDay(previous.createdAt, message.createdAt)
                      const grouped =
                        !showDate &&
                        !!previous &&
                        previous.senderRole === message.senderRole &&
                        new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() < 5 * 60 * 1000
                      return (
                        <div key={message.id}>
                          {showDate && <DaySeparator value={message.createdAt} />}
                          <MessageBubble message={message} groupedWithPrevious={grouped} />
                        </div>
                      )
                    })
                  )}
                  <div ref={bottomRef} />
                </div>
              </ScrollArea>

              {selectedThread.writable ? (
                <footer className="border-t border-border bg-white p-3 md:px-5 md:py-4">
                  <div className="mx-auto max-w-3xl">
                    {file && (
                      <div className="mb-2 flex items-center gap-2.5 rounded-xl border border-border bg-slate-50 p-2 pr-1.5 text-xs">
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                            file.type === "application/pdf" ? "bg-red-50 text-red-600" : "bg-brand-blue/10 text-brand-blue",
                          )}
                        >
                          {file.type === "application/pdf" ? <FileText className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-foreground">{file.name}</span>
                          <span className="text-muted-foreground">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={sendMutation.isPending}
                          onClick={() => setFile(null)}
                          aria-label="Remove attachment"
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    )}
                    {uploadProgress !== null && (
                      <div className="mb-2 h-1 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full bg-brand-blue transition-all" style={{ width: `${uploadProgress}%` }} />
                      </div>
                    )}
                    <div className="flex items-end gap-1.5 rounded-2xl border border-border bg-white p-1.5 shadow-[0_1px_2px_rgba(10,22,48,0.04)] transition-colors focus-within:border-brand-blue/60 focus-within:ring-[3px] focus-within:ring-brand-blue/15">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        className="hidden"
                        onChange={selectFile}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 rounded-xl text-slate-500 hover:text-brand-navy"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={Boolean(file) || sendMutation.isPending}
                        aria-label="Attach image or PDF"
                      >
                        <Paperclip className="h-4 w-4" />
                      </Button>
                      <Textarea
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        onKeyDown={onComposerKeyDown}
                        placeholder={`Message ${selectedThread.condition.patient.name.split(/\s+/)[0]}…`}
                        rows={1}
                        maxLength={4000}
                        disabled={sendMutation.isPending}
                        className="max-h-32 min-h-9 flex-1 resize-none border-0 bg-transparent px-1.5 py-2 shadow-none focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent"
                      />
                      <Button
                        size="icon"
                        className="h-9 w-9 shrink-0 rounded-xl bg-brand-navy text-white hover:bg-brand-deep disabled:bg-slate-200 disabled:text-slate-400 disabled:opacity-100"
                        disabled={!canSend}
                        onClick={() => sendMutation.mutate()}
                        aria-label="Send message"
                      >
                        {sendMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
                      </Button>
                    </div>
                    <p className="mt-1.5 hidden px-1 text-[11px] text-slate-400 md:block">
                      <kbd className="font-sans font-medium text-slate-500">Enter</kbd> to send ·{" "}
                      <kbd className="font-sans font-medium text-slate-500">Shift + Enter</kbd> for a new line · JPG, PNG, WEBP or PDF up to 10 MB
                    </p>
                  </div>
                </footer>
              ) : (
                <footer className="flex items-center justify-center gap-2 border-t border-border bg-white p-4 text-sm text-muted-foreground">
                  <LockKeyhole className="h-4 w-4 text-slate-400" />
                  This care period has ended. Message history remains available.
                </footer>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
