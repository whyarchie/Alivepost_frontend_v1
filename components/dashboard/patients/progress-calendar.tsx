"use client"

import { useMemo, useState } from "react"
import { format } from "date-fns"
import { Activity, CalendarDays, ListChecks, MessageSquareQuote, Phone } from "lucide-react"

import { Calendar } from "@/components/ui/calendar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { EmptyState, IconTile, StatusPill, toneForStatus } from "@/components/dashboard/kit"
import { Eyebrow, StatusBadge } from "./shared"

// ─── Tracked Progress Calendar ───────────────────────────────────
// A single check-in flattened out of its parent condition, so the calendar
// (date) becomes the primary axis rather than the condition.
interface ProgressQuestion {
  question: string
  isText?: boolean
}

interface ProgressAnswer {
  question: string
  answer?: unknown
}

interface ProgressEntry {
  id: number | string
  scheduledDate: string
  followUpStatus?: string | null
  percentageRecovery?: number | null
  description?: string | null
  questions?: ProgressQuestion[] | null
  answer?: ProgressAnswer[] | null
  jsonField?: unknown
}

export interface ProgressCondition {
  diseaseId?: number | string
  disease?: { name?: string | null } | null
  status?: string | null
  patientProgress?: ProgressEntry[] | null
}

interface FlatProgress {
  id: number | string
  scheduledDate: string
  followUpStatus?: string | null
  percentageRecovery?: number | null
  description?: string | null
  questions?: ProgressQuestion[] | null
  answer?: ProgressAnswer[] | null
  jsonField?: unknown
  conditionName: string
  conditionStatus: string
}

interface CallData {
  summary: string | null
  fields: Array<{ key: string; value: unknown }>
}

export function formatCallDataValue(value: unknown): string {
  if (value === undefined || value === "") return "—"
  if (value === null) return "null"
  if (typeof value === "string") return value
  if (typeof value === "number" || typeof value === "boolean") return String(value)

  try {
    return JSON.stringify(value, null, 2) ?? String(value)
  } catch {
    return String(value)
  }
}

export function getCallData(value: unknown): CallData {
  if (value === null || value === undefined) {
    return { summary: null, fields: [] }
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    const entries = Object.entries(value as Record<string, unknown>)
    const callSummary = entries.find(([key]) => key === "callSummary")?.[1]
    const summaryText = callSummary === undefined || callSummary === null
      ? ""
      : formatCallDataValue(callSummary).trim()

    return {
      summary: summaryText || null,
      fields: entries
        .filter(([key]) => key !== "callSummary")
        .map(([key, fieldValue]) => ({ key, value: fieldValue })),
    }
  }

  if (Array.isArray(value) && value.length === 0) {
    return { summary: null, fields: [] }
  }

  // Older records may contain a top-level array or primitive even though the
  // current admin editor writes an object. Keep those records readable.
  return { summary: null, fields: [{ key: "Data", value }] }
}

function FollowUpPill({ status }: { status?: string | null }) {
  return (
    <StatusPill tone={status ? toneForStatus(status) : "neutral"}>
      Follow-up: {status || "N/A"}
    </StatusPill>
  )
}

function SelectedDayHeading({ date, count }: { date?: Date; count: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <CalendarDays className="h-4 w-4 text-brand-blue" />
      <h4 className="text-[15px] font-semibold text-foreground">
        {date ? format(date, "EEEE, dd MMM yyyy") : "Select a date"}
      </h4>
      {count > 0 && (
        <StatusPill tone="neutral" dot={false}>
          {count} check-in{count > 1 ? "s" : ""}
        </StatusPill>
      )}
    </div>
  )
}

// Renders the patient's tracked progress as a month calendar: days that have
// check-ins are dotted, and clicking a day lists that day's check-ins.
export function ProgressCalendar({ conditions }: { conditions: ProgressCondition[] }) {
  // Flatten every check-in across all conditions, tagging each with the
  // condition it belongs to (we no longer group the UI by condition).
  const entries = useMemo<FlatProgress[]>(() => {
    const list: FlatProgress[] = []
    for (const c of conditions) {
      for (const p of c.patientProgress || []) {
        list.push({
          ...p,
          conditionName: c.disease?.name || `Disease #${c.diseaseId}`,
          conditionStatus: c.status || "STABLE",
        })
      }
    }
    return list
  }, [conditions])

  // Bucket the check-ins by calendar day (local yyyy-MM-dd).
  const byDay = useMemo(() => {
    const map = new Map<string, FlatProgress[]>()
    for (const e of entries) {
      if (!e.scheduledDate) continue
      const key = format(new Date(e.scheduledDate), "yyyy-MM-dd")
      const arr = map.get(key)
      if (arr) arr.push(e)
      else map.set(key, [e])
    }
    return map
  }, [entries])

  // Dates that should show a dot on the calendar.
  const progressDates = useMemo(
    () => Array.from(byDay.keys()).map((k) => new Date(`${k}T00:00:00`)),
    [byDay]
  )

  // Open on — and pre-select — the most recent check-in.
  const latestDate = useMemo(() => {
    if (progressDates.length === 0) return undefined
    return progressDates.reduce((a, b) => (a.getTime() > b.getTime() ? a : b))
  }, [progressDates])

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(latestDate)
  const [month, setMonth] = useState<Date>(latestDate ?? new Date())

  const selectedKey = selectedDate ? format(selectedDate, "yyyy-MM-dd") : ""
  const selectedEntries = byDay.get(selectedKey) || []
  const selectedCallEntries = selectedEntries.map((entry) => ({
    entry,
    callData: getCallData(entry.jsonField),
  }))
  const hasCallData = selectedCallEntries.some(
    ({ callData }) => Boolean(callData.summary) || callData.fields.length > 0
  )

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[auto_1fr]">
      {/* Month calendar */}
      <div className="mx-auto w-fit rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(10,22,48,0.04)] lg:sticky lg:top-20 lg:mx-0">
        <Calendar
          mode="single"
          month={month}
          onMonthChange={setMonth}
          selected={selectedDate}
          // Ignore deselect clicks so a day always stays selected.
          onSelect={(d) => { if (d) setSelectedDate(d) }}
          modifiers={{ hasProgress: progressDates }}
          modifiersClassNames={{
            hasProgress:
              "font-semibold text-brand-blue after:absolute after:bottom-[3px] after:left-1/2 after:-translate-x-1/2 after:h-1 after:w-1 after:rounded-full after:bg-brand-blue after:content-['']",
          }}
          className="p-0"
        />
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-blue" />
            Days with check-ins
          </span>
          <span className="tabular-nums">{byDay.size} day{byDay.size === 1 ? "" : "s"}</span>
        </div>
      </div>

      {/* The calendar is shared by both selected-day data views. */}
      <Tabs defaultValue="patient-answer" className="w-full min-w-0">
        <TabsList className="h-auto w-full justify-start gap-1 rounded-xl border border-border bg-card p-1 sm:w-fit">
          <TabsTrigger value="patient-answer" className="rounded-lg px-3 py-1.5 data-[state=active]:bg-brand-navy data-[state=active]:text-white data-[state=active]:shadow-none">
            <ListChecks className="h-4 w-4" /> Patient answers
          </TabsTrigger>
          <TabsTrigger value="call-summary" className="rounded-lg px-3 py-1.5 data-[state=active]:bg-brand-navy data-[state=active]:text-white data-[state=active]:shadow-none">
            <Phone className="h-4 w-4" /> Call summary
          </TabsTrigger>
        </TabsList>

        <TabsContent value="patient-answer" className="mt-4 space-y-3">
          <SelectedDayHeading date={selectedDate} count={selectedEntries.length} />

          {selectedEntries.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="No check-ins on this date"
              description="Pick a dotted day to view its check-ins."
            />
          ) : (
            <div className="grid gap-4">
              {selectedEntries.map((p) => (
                <div key={p.id} className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(10,22,48,0.04)]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <IconTile icon={Activity} tone="info" className="h-9 w-9 [&_svg]:h-[18px] [&_svg]:w-[18px]" />
                      <div>
                        <p className="text-sm font-semibold leading-snug text-foreground">{p.conditionName}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">Condition check-in</p>
                      </div>
                      <StatusBadge status={p.conditionStatus} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <FollowUpPill status={p.followUpStatus} />
                      {p.percentageRecovery !== null && p.percentageRecovery !== undefined && (
                        <StatusPill tone="success">Recovery {p.percentageRecovery}%</StatusPill>
                      )}
                    </div>
                  </div>

                  {p.percentageRecovery !== null && p.percentageRecovery !== undefined && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-brand-green"
                        style={{ width: `${Math.max(0, Math.min(100, p.percentageRecovery))}%` }}
                      />
                    </div>
                  )}

                  {p.description && (
                    <div className="flex gap-2 rounded-xl border border-border bg-brand-mist p-3 text-sm text-muted-foreground">
                      <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                      <span className="italic">&ldquo;{p.description}&rdquo;</span>
                    </div>
                  )}

                  {p.questions && p.questions.length > 0 ? (
                    <div className="space-y-2">
                      <Eyebrow>Check-in responses</Eyebrow>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {p.questions.map((q, qIdx) => {
                          const answerObj = Array.isArray(p.answer)
                            ? p.answer.find((a) => a.question === q.question)
                            : null
                          const answerVal = answerObj ? answerObj.answer : undefined
                          return (
                            <div key={qIdx} className="flex flex-col gap-2 rounded-xl border border-border bg-brand-mist/60 p-3">
                              <span className="text-[13px] text-muted-foreground">{q.question}</span>
                              {q.isText ? (
                                <span className="text-sm font-medium text-foreground">{formatCallDataValue(answerVal)}</span>
                              ) : (
                                <span className="w-fit rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-brand-navy ring-1 ring-inset ring-border">
                                  {formatCallDataValue(answerVal)}
                                </span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs italic text-muted-foreground">No checklist questions answered for this check-in.</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="call-summary" className="mt-4 space-y-3">
          <SelectedDayHeading date={selectedDate} count={selectedEntries.length} />

          {selectedEntries.length === 0 ? (
            <EmptyState
              icon={Phone}
              title="No call summaries on this date"
              description="Pick a dotted day to view its call details."
            />
          ) : !hasCallData ? (
            <EmptyState
              icon={Phone}
              title="No call details recorded for this date"
              description="An admin can add them to the corresponding progress entry."
            />
          ) : (
            <div className="grid gap-4">
              {selectedCallEntries.map(({ entry, callData }) => (
                <div key={entry.id} className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(10,22,48,0.04)]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <IconTile icon={Phone} tone="info" className="h-9 w-9 [&_svg]:h-[18px] [&_svg]:w-[18px]" />
                      <div>
                        <p className="text-sm font-semibold leading-snug text-foreground">{entry.conditionName}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">Follow-up call</p>
                      </div>
                      <StatusBadge status={entry.conditionStatus} />
                    </div>
                    <FollowUpPill status={entry.followUpStatus} />
                  </div>

                  {callData.summary ? (
                    <div className="space-y-1.5">
                      <Eyebrow>Call summary</Eyebrow>
                      <p className="whitespace-pre-wrap break-words rounded-xl border border-border bg-brand-mist p-4 text-sm leading-relaxed text-foreground">
                        {callData.summary}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs italic text-muted-foreground">No narrative call summary recorded for this check-in.</p>
                  )}

                  {callData.fields.length > 0 && (
                    <div className="space-y-2">
                      <Eyebrow>Additional data</Eyebrow>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {callData.fields.map(({ key, value }) => (
                          <div key={key} className="min-w-0 rounded-xl border border-border bg-brand-mist/60 p-3">
                            <p className="break-words text-xs font-medium text-muted-foreground">{key}</p>
                            <pre className="mt-1 whitespace-pre-wrap break-words font-sans text-sm text-foreground">
                              {formatCallDataValue(value)}
                            </pre>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
