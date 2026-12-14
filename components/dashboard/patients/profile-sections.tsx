"use client"

import Link from "next/link"
import { format } from "date-fns"
import type { LucideIcon } from "lucide-react"
import {
  Activity, Building2, CalendarDays, CalendarPlus, Check, Clock, Droplets, FileText,
  IdCard, ListChecks, NotebookPen, Phone, Pill, Stethoscope, ThumbsDown, ThumbsUp, User, X,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { IconTile, InitialsAvatar, StatusPill } from "@/components/dashboard/kit"
import { Eyebrow, StatusBadge, ageFromDob, conditionName, titleCase } from "./shared"
import { getPaidConditionWindow, toUtcDateKey, utcCalendarDaysBetween } from "@/lib/condition-window"

/**
 * Where today sits inside a condition's paid treatment window. Uses the same
 * inclusive UTC calendar-day window the backend bills and validates against
 * (lib/condition-window.ts), so these labels agree with the Extend/Assign dialogs.
 */
function treatmentWindow(c: any) {
  const window = getPaidConditionWindow(c)
  const today = toUtcDateKey(new Date())
  if (!window || !today) return null

  const totalDays = (utcCalendarDaysBetween(window.start, window.end) ?? 0) + 1
  if (today < window.start) {
    return { state: "upcoming" as const, pct: 0, daysLeft: utcCalendarDaysBetween(today, window.start) }
  }
  if (today > window.end) return { state: "ended" as const, pct: 100, daysLeft: 0 }

  const elapsedDays = (utcCalendarDaysBetween(window.start, today) ?? 0) + 1
  return {
    state: "active" as const,
    pct: Math.min(100, (elapsedDays / totalDays) * 100),
    daysLeft: utcCalendarDaysBetween(today, window.end),
  }
}

export function hasActiveTreatment(conditions: any[]): boolean {
  return conditions.some((c) => {
    const w = treatmentWindow(c)
    return w?.state === "active"
  })
}

/* ─────────────────────────── Header ─────────────────────────── */

function MetaItem({ icon: Icon, children, className }: { icon: LucideIcon; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-muted-foreground", className)}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {children}
    </span>
  )
}

export interface ProfileStat {
  key: string
  label: string
  value: number
  icon: LucideIcon
}

export function PatientProfileHeader({
  patient,
  conditions,
  stats,
  activeStat,
  onStatClick,
  actions,
}: {
  patient: any
  conditions: any[]
  stats: ProfileStat[]
  activeStat: string
  onStatClick: (key: string) => void
  actions: React.ReactNode
}) {
  const age = ageFromDob(patient.dateOfBirth)
  const active = hasActiveTreatment(conditions)

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(10,22,48,0.04)]">
      <div className="relative p-5 md:p-6">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-brand-mist to-transparent" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <InitialsAvatar name={patient.name} className="h-14 w-14 text-base ring-4 ring-white md:h-16 md:w-16 md:text-lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display truncate text-2xl font-semibold tracking-[-0.03em] text-foreground md:text-[28px]">
                  {patient.name}
                </h1>
                {active ? (
                  <StatusPill tone="success">Under care</StatusPill>
                ) : (
                  <StatusPill tone="neutral">No active treatment</StatusPill>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <MetaItem icon={Phone} className="tabular-nums text-foreground">{patient.mobileNumber}</MetaItem>
                <MetaItem icon={User}>
                  {titleCase(patient.gender)}{age !== null ? `, ${age} yrs` : ""}
                </MetaItem>
                {patient.dateOfBirth && (
                  <MetaItem icon={CalendarDays}>Born {format(new Date(patient.dateOfBirth), "dd MMM yyyy")}</MetaItem>
                )}
                {patient.bloodGroup && (
                  <MetaItem icon={Droplets} className="font-medium text-red-600">{patient.bloodGroup}</MetaItem>
                )}
                {patient.idType && patient.idNumber && (
                  <MetaItem icon={IdCard} className="tabular-nums">{patient.idType}: {patient.idNumber}</MetaItem>
                )}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        </div>
      </div>

      <div role="tablist" aria-label="Patient record sections" className="grid grid-cols-2 border-t border-border md:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon
          const isActive = activeStat === s.key
          return (
            <button
              key={s.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={s.label}
              onClick={() => onStatClick(s.key)}
              className={cn(
                "group relative flex items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-brand-mist/70 md:px-6",
                i % 2 === 1 && "border-l border-border",
                i >= 2 && "border-t border-border md:border-t-0",
                i === 2 && "md:border-l",
              )}
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                  isActive ? "bg-brand-navy text-white" : "bg-brand-mist text-brand-blue ring-1 ring-border"
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-xl font-semibold leading-none tracking-[-0.03em] tabular-nums text-foreground">
                  {s.value}
                </p>
                <p className="mt-1 truncate text-xs text-muted-foreground">{s.label}</p>
              </div>
              {isActive && <span className="absolute inset-x-5 bottom-0 h-0.5 rounded-full bg-brand-blue md:inset-x-6" />}
            </button>
          )
        })}
      </div>
    </section>
  )
}

/* ─────────────────────────── Conditions ─────────────────────────── */

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <Eyebrow>{label}</Eyebrow>
      <p className="mt-1 break-words text-sm font-medium text-foreground">{children}</p>
    </div>
  )
}

export function ConditionCard({
  condition: c,
  mobileNumber,
  onExtend,
  onAssignMedicine,
  onInstructions,
}: {
  condition: any
  mobileNumber: string
  onExtend: () => void
  onAssignMedicine: () => void
  onInstructions: () => void
}) {
  const w = treatmentWindow(c)
  const medCount = c.medicineAlloted?.length || 0
  const checkIns = c.patientProgress?.length || 0
  const hasNotes = c.DoctorReccommendation || c.invoiceRecommendation

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(10,22,48,0.04)]">
      <div className="p-5 md:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <IconTile icon={Activity} tone="info" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-base font-semibold text-foreground">{conditionName(c)}</h4>
                <StatusBadge status={c.status} />
              </div>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {medCount} medicine{medCount === 1 ? "" : "s"} · {checkIns} check-in{checkIns === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          {w && (
            <div className="shrink-0">
              {w.state === "active" && (
                <StatusPill tone={w.daysLeft !== null && w.daysLeft <= 3 ? "warning" : "success"}>
                  {w.daysLeft === 0 ? "Ends today" : `${w.daysLeft} day${w.daysLeft === 1 ? "" : "s"} left`}
                </StatusPill>
              )}
              {w.state === "upcoming" && <StatusPill tone="info">Starts in {w.daysLeft}d</StatusPill>}
              {w.state === "ended" && <StatusPill tone="neutral">Window ended</StatusPill>}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
          <Fact label="Hospital patient ID">{c.HospitalPatientId || "—"}</Fact>
          <Fact label="Hospital">
            {c.hospital ? (
              <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 text-muted-foreground" />{c.hospital.name}</span>
            ) : "—"}
          </Fact>
          <Fact label="Doctor">
            {c.doctor ? (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{c.doctor.name}</span>
                {c.doctor.specialization?.name && (
                  <span className="text-xs font-normal text-muted-foreground">
                    · {c.doctor.specialization.name}
                  </span>
                )}
              </span>
            ) : "—"}
          </Fact>
          <Fact label="Treatment window">
            {format(new Date(c.startDate), "dd MMM yyyy")}
            {c.endDate ? ` — ${format(new Date(c.endDate), "dd MMM yyyy")}` : " — Present"}
          </Fact>
        </div>

        {w && w.pct !== null && w.state !== "ended" && (
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-brand-blue"
              style={{ width: `${w.pct}%` }}
            />
          </div>
        )}

        {hasNotes && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {c.DoctorReccommendation && (
              <div className="rounded-xl border border-border bg-brand-mist/60 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-green-ink">
                  <ThumbsUp className="h-3.5 w-3.5" /> Do&apos;s
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-muted-foreground">{c.DoctorReccommendation}</p>
              </div>
            )}
            {c.invoiceRecommendation && (
              <div className="rounded-xl border border-border bg-brand-mist/60 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <ThumbsDown className="h-3.5 w-3.5" /> Don&apos;ts
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-muted-foreground">{c.invoiceRecommendation}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-brand-mist/50 px-5 py-3 md:px-6">
        <Button size="sm" variant="outline" className="gap-1.5 rounded-lg bg-white" asChild>
          <Link href={`/dashboard/create-progress?mobile=${mobileNumber}&conditionId=${c.id}`}>
            <ListChecks className="h-4 w-4" /> Add Question
          </Link>
        </Button>
        <Button size="sm" variant="outline" className="gap-1.5 rounded-lg bg-white" onClick={onAssignMedicine}>
          <Pill className="h-4 w-4" /> Assign Medicine
        </Button>
        <Button size="sm" variant="outline" className="gap-1.5 rounded-lg bg-white" onClick={onInstructions}>
          <NotebookPen className="h-4 w-4" />
          {hasNotes ? "Edit Instructions" : "Add Instructions"}
        </Button>
        <Button size="sm" variant="ghost" className="gap-1.5 rounded-lg sm:ml-auto" onClick={onExtend}>
          <CalendarPlus className="h-4 w-4" /> Extend
        </Button>
      </div>
    </article>
  )
}

/* ─────────────────────────── Medicines ─────────────────────────── */

export function MedicineCard({ med: m }: { med: any }) {
  const logs: any[] = m.MedicineStatus || []
  const taken = logs.filter((s) => s.medicineTaken).length
  const adherence = logs.length > 0 ? Math.round((taken / logs.length) * 100) : null
  const timings: string[] = (m.timings || []).map((t: any) =>
    typeof t === "string" ? t : t.timing ? format(new Date(t.timing), "HH:mm") : ""
  ).filter(Boolean)

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(10,22,48,0.04)]">
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="flex min-w-0 items-start gap-3">
          <IconTile icon={Pill} tone="success" className="h-9 w-9 [&_svg]:h-[18px] [&_svg]:w-[18px]" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-snug text-foreground">{m.medicine?.brandName || `Med #${m.medicineId}`}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{m.medicine?.genericName || "Generic Medicine"}</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <StatusPill tone="neutral" dot={false}>Qty {m.quantity}</StatusPill>
              {m.medicine?.dosageStrength && (
                <StatusPill tone="neutral" dot={false}>{m.medicine.dosageStrength} {m.medicine.dosageForm}</StatusPill>
              )}
            </div>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <Eyebrow>Till</Eyebrow>
          <p className="mt-0.5 text-xs font-medium text-foreground">{format(new Date(m.tillDate), "dd MMM yyyy")}</p>
        </div>
      </div>

      {timings.length > 0 && (
        <div className="mx-5 mb-4 flex flex-wrap items-center gap-1.5">
          <Clock className="mr-0.5 h-3.5 w-3.5 text-brand-blue" />
          {timings.map((t, i) => (
            <span key={`${t}-${i}`} className="rounded-md bg-brand-mist px-1.5 py-0.5 text-xs font-medium tabular-nums text-brand-navy ring-1 ring-inset ring-border">
              {t}
            </span>
          ))}
        </div>
      )}

      {/* Compliance log */}
      <div className="mt-auto border-t border-border px-5 py-4">
        {logs.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Eyebrow>Compliance history</Eyebrow>
              <span className={cn(
                "text-xs font-semibold tabular-nums",
                adherence !== null && adherence < 60 ? "text-red-600" : adherence !== null && adherence < 85 ? "text-amber-700" : "text-brand-green-ink"
              )}>
                {taken}/{logs.length} taken · {adherence}%
              </span>
            </div>
            <div className="grid max-h-40 gap-1 overflow-y-auto pr-1">
              {logs.map((status: any) => (
                <div key={status.id} className="rounded-lg px-2 py-1.5 text-xs hover:bg-brand-mist/70">
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn(
                      "inline-flex items-center gap-1.5 font-medium",
                      status.medicineTaken ? "text-brand-green-ink" : "text-red-600"
                    )}>
                      {status.medicineTaken ? (
                        <><Check className="h-3.5 w-3.5" /> Taken</>
                      ) : (
                        <><X className="h-3.5 w-3.5" /> Missed</>
                      )}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {format(new Date(status.createdAt), "dd MMM, HH:mm")}
                    </span>
                  </div>
                  {status.remark && (
                    <p className="mt-0.5 pl-5 text-[11px] italic text-muted-foreground">&ldquo;{status.remark}&rdquo;</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-center text-xs italic text-muted-foreground">No logs recorded yet</p>
        )}
      </div>
    </div>
  )
}

/* ─────────────────────────── History ─────────────────────────── */

export function HistoryTimeline({ items }: { items: any[] }) {
  return (
    <ol className="relative space-y-3 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(10,22,48,0.04)] md:p-6">
      {items.map((h: any, i: number) => (
        <li key={h.id} className="relative flex gap-4 pb-1">
          <div className="flex flex-col items-center">
            <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-mist text-brand-blue ring-1 ring-border">
              <FileText className="h-3.5 w-3.5" />
            </span>
            {i < items.length - 1 && <span className="mt-1 w-px flex-1 bg-border" />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1 pb-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-foreground">{conditionName(h)}</h4>
                {h.disease?.type && <StatusPill tone="neutral" dot={false}>{h.disease.type}</StatusPill>}
              </div>
              {h.description && <p className="mt-1 text-sm text-muted-foreground">{h.description}</p>}
            </div>
            <div className="shrink-0 text-xs text-muted-foreground sm:text-right">
              <p className="font-medium text-foreground">{format(new Date(h.startDate), "dd MMM yyyy")}</p>
              <p>{h.endDate ? `to ${format(new Date(h.endDate), "dd MMM yyyy")}` : "Ongoing"}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}
