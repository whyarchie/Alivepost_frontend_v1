"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { AlertCircle, ArrowLeft, CalendarCheck2, CheckCircle2, ChevronRight, Droplets, Phone, RotateCw, Stethoscope } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DataPagination } from "@/components/data-pagination"
import {
  EmptyState, InitialsAvatar, PageContainer, PageHeader, StatusPill, toneForStatus,
} from "@/components/dashboard/kit"
import { getRecoveredPatients } from "@/lib/api"
import { cn } from "@/lib/utils"

function ageFrom(dateOfBirth?: string | null) {
  if (!dateOfBirth) return null
  return Math.floor((new Date().getTime() - new Date(dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
}

function prettyEnum(value?: string | null) {
  if (!value) return null
  const s = value.replace(/_/g, " ").toLowerCase()
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatDate(date?: string | null) {
  if (!date) return null
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return null
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(parsed)
}

function durationDays(startDate?: string | null, endDate?: string | null) {
  if (!startDate || !endDate) return null
  const start = new Date(startDate).getTime()
  const end = new Date(endDate).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null
  return Math.max(1, Math.round((end - start) / 86_400_000))
}

const GRID = "md:grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.75fr)_minmax(0,0.85fr)_minmax(0,1.3fr)_minmax(0,1.1fr)_auto] md:items-center md:gap-5"

export default function RecoveredPatientsPage() {
  const [page, setPage] = useState(1)
  const limit = 10

  const { data: recoveredData, isLoading, isError, error } = useQuery({
    queryKey: ["recovered-patients", page],
    queryFn: () => getRecoveredPatients(page, limit),
  })

  const patients = recoveredData?.data?.patients || []
  const pagination = recoveredData?.data?.pagination || {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow={
          <Link href="/dashboard" className="inline-flex items-center gap-1 hover:text-brand-navy">
            <ArrowLeft className="h-3.5 w-3.5" /> Overview
          </Link>
        }
        title="Recovered patients"
        description="Patients who have completed treatment and recovery at your hospital."
        actions={
          !isLoading && !isError ? (
            <StatusPill tone={pagination.total > 0 ? "success" : "neutral"} className="px-3 py-1 text-[13px]">
              <span className="tabular-nums">{pagination.total}</span> {pagination.total === 1 ? "patient" : "patients"}
            </StatusPill>
          ) : undefined
        }
      />

      {isLoading ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="hidden h-11 border-b border-border bg-brand-mist md:block" />
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="hidden h-5 w-28 rounded-full sm:block" />
                <Skeleton className="hidden h-8 w-24 rounded-lg sm:block" />
              </div>
            ))}
          </div>
        </div>
      ) : isError ? (
        <EmptyState
          icon={AlertCircle}
          title="Failed to load recovered patients"
          description={(error as Error)?.message || "An error occurred."}
          className="border-red-200 bg-red-50/40 [&>span:first-child]:text-red-600"
          action={
            <Button variant="outline" size="sm" onClick={() => window.location.reload()} className="gap-1.5 rounded-lg bg-white">
              <RotateCw className="h-3.5 w-3.5" /> Retry
            </Button>
          }
        />
      ) : patients.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No recovered patients yet"
          description="Patients marked as recovered will appear here once their treatment is completed."
          className="bg-white py-20 [&>span:first-child]:text-brand-green-ink"
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(10,22,48,0.04)]"
        >
          {/* Column header (desktop) */}
          <div
            className={cn(
              "hidden h-11 border-b border-border bg-brand-mist pl-6 pr-5 text-xs font-medium uppercase tracking-wide text-muted-foreground",
              GRID
            )}
          >
            <span>Patient</span>
            <span>Gender &amp; age</span>
            <span>Mobile</span>
            <span>Condition &amp; doctor</span>
            <span>Recovery timeline</span>
            <span className="w-[116px] text-right">Action</span>
          </div>

          <ul className="divide-y divide-border">
            {patients.map((pat: any) => {
              const age = ageFrom(pat.dateOfBirth)
              const conditions: any[] = pat.conditions || []
              const recoveredConditions = conditions.filter((c) => c.status === "RECOVERED")
              const ongoingConditions = conditions.filter((c) => c.status !== "RECOVERED")
              const displayConditions = recoveredConditions.length > 0 ? recoveredConditions : conditions

              return (
                <li key={pat.id}>
                  <Link
                    href={`/dashboard/patients?mobile=${pat.mobileNumber}`}
                    className={cn(
                      "group relative flex flex-col gap-3 py-4 pl-6 pr-5 transition-colors hover:bg-brand-mist/70 focus-visible:bg-brand-mist focus-visible:outline-none",
                      GRID
                    )}
                  >
                    {/* Recovery stripe */}
                    <span
                      aria-hidden
                      className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-emerald-500"
                    />

                    {/* Patient */}
                    <div className="flex min-w-0 items-center gap-3">
                      <InitialsAvatar name={pat.name} className="h-10 w-10" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{pat.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-px text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                            <Droplets className="h-3 w-3" /> {pat.bloodGroup || "—"}
                          </span>
                          {displayConditions[0]?.HospitalPatientId && (
                            <span className="font-mono text-[11px] text-muted-foreground">
                              #{displayConditions[0].HospitalPatientId}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Gender & age */}
                    <div className="flex items-baseline gap-2 text-sm md:block">
                      <p className="text-foreground">{prettyEnum(pat.gender) || "—"}</p>
                      <p className="text-xs text-muted-foreground md:mt-0.5">
                        {age !== null ? `${age} years old` : "Age unknown"}
                      </p>
                    </div>

                    {/* Mobile */}
                    <p className="flex items-center gap-1.5 font-mono text-[13px] tabular-nums text-slate-600">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground md:hidden" />
                      {pat.mobileNumber || "—"}
                    </p>

                    {/* Condition & doctor */}
                    <div className="flex min-w-0 flex-col items-start gap-2">
                      {displayConditions.length > 0 ? (
                        displayConditions.map((cond: any, cIdx: number) => (
                          <div key={cond.id || cIdx} className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {cond.disease?.name || `Disease #${cond.diseaseId}`}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                              <Stethoscope className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {cond.doctor?.name || "Unassigned doctor"}
                                {cond.doctor?.specialization?.name
                                  ? ` · ${cond.doctor.specialization.name}`
                                  : ""}
                              </span>
                            </p>
                          </div>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">No recorded conditions</span>
                      )}

                      {ongoingConditions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {ongoingConditions.map((cond: any, idx: number) => (
                            <StatusPill key={cond.id || idx} tone={toneForStatus(cond.status)} className="text-[11px]">
                              {cond.disease?.name || `Condition #${cond.id}`} · {prettyEnum(cond.status)}
                            </StatusPill>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Recovery timeline */}
                    <div className="flex flex-col gap-2">
                      {displayConditions.length > 0 ? (
                        displayConditions.map((cond: any, cIdx: number) => {
                          const startLabel = formatDate(cond.startDate)
                          const endLabel = formatDate(cond.endDate)
                          const days = durationDays(cond.startDate, cond.endDate)

                          return (
                            <div key={cond.id || cIdx} className="text-sm">
                              <p className="flex items-center gap-1.5 font-medium text-foreground tabular-nums">
                                <CalendarCheck2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                {endLabel || "Completed"}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                                {startLabel && endLabel
                                  ? `${startLabel} – ${endLabel}${days !== null ? ` · ${days}d` : ""}`
                                  : startLabel
                                    ? `Started ${startLabel}`
                                    : "Timeline unavailable"}
                              </p>
                            </div>
                          )
                        })
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>

                    {/* Action */}
                    <span className="inline-flex h-8 w-fit items-center gap-1 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-brand-navy shadow-sm transition-colors group-hover:border-brand-navy group-hover:bg-brand-navy group-hover:text-white whitespace-nowrap md:w-[116px] md:justify-center">
                      View profile <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>

          {/* Footer */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-3 sm:flex-row">
            <p className="text-[13px] text-muted-foreground">
              Page <span className="font-medium tabular-nums text-foreground">{page}</span> of{" "}
              <span className="font-medium tabular-nums text-foreground">{pagination.totalPages || 1}</span>
              {" · "}
              <span className="font-medium tabular-nums text-foreground">{pagination.total}</span>{" "}
              {pagination.total === 1 ? "patient" : "patients"}
            </p>
            {pagination.totalPages > 1 && (
              <div>
                <DataPagination page={page} totalPages={pagination.totalPages} onPageChange={setPage} />
              </div>
            )}
          </div>
        </motion.div>
      )}
    </PageContainer>
  )
}
