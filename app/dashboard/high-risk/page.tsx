"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { motion } from "framer-motion"
import { AlertCircle, ArrowLeft, ChevronRight, Droplets, HeartPulse, Phone, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DataPagination } from "@/components/data-pagination"
import {
  EmptyState, InitialsAvatar, PageContainer, PageHeader, StatusPill, toneForStatus,
} from "@/components/dashboard/kit"
import { getHighRiskPatients } from "@/lib/api"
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

const GRID = "md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.9fr)_minmax(0,1.6fr)_auto] md:items-center md:gap-6"

export default function HighRiskPatientsPage() {
  const [page, setPage] = useState(1)
  const limit = 10

  const { data: highRiskData, isLoading, isError, error } = useQuery({
    queryKey: ["high-risk-patients", page],
    queryFn: () => getHighRiskPatients(page, limit),
  })

  const patients = highRiskData?.data?.patients || []
  const pagination = highRiskData?.data?.pagination || {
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
        title="High-risk patients"
        description="Patients flagged with critical medical indicators or high-risk conditions."
        actions={
          !isLoading && !isError ? (
            <StatusPill tone={pagination.total > 0 ? "warning" : "success"} className="px-3 py-1 text-[13px]">
              <span className="tabular-nums">{pagination.total}</span> flagged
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
          title="Failed to load high-risk patients"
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
          icon={HeartPulse}
          title="No high-risk patients"
          description="Great news — no patients are currently flagged as high risk."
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
            <span>Conditions</span>
            <span className="w-[116px] text-right">Action</span>
          </div>

          <ul className="divide-y divide-border">
            {patients.map((pat: any) => {
              const age = ageFrom(pat.dateOfBirth)
              const conditions: any[] = pat.conditions || []
              const severity = conditions.some((c) => toneForStatus(c.status || "High Risk") === "danger")
                ? "danger"
                : "warning"

              return (
                <li key={pat.id}>
                  <Link
                    href={`/dashboard/patients?mobile=${pat.mobileNumber}`}
                    className={cn(
                      "group relative flex flex-col gap-3 py-4 pl-6 pr-5 transition-colors hover:bg-brand-mist/70 focus-visible:bg-brand-mist focus-visible:outline-none",
                      GRID
                    )}
                  >
                    {/* Triage stripe */}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-y-3 left-0 w-1 rounded-r-full",
                        severity === "danger" ? "bg-red-500" : "bg-amber-400"
                      )}
                    />

                    {/* Patient */}
                    <div className="flex min-w-0 items-center gap-3">
                      <InitialsAvatar name={pat.name} className="h-10 w-10" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{pat.name}</p>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-red-50 px-1.5 py-px text-[11px] font-semibold text-red-700 ring-1 ring-inset ring-red-100">
                          <Droplets className="h-3 w-3" /> {pat.bloodGroup || "—"}
                        </span>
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

                    {/* Conditions */}
                    <div className="flex flex-col items-start gap-1.5">
                      {conditions.length > 0 ? (
                        conditions.map((cond: any, cIdx: number) => (
                          <div key={cond.id || cIdx} className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {cond.disease?.name || `Disease #${cond.diseaseId}`}
                            </span>
                            <StatusPill tone={toneForStatus(cond.status || "High Risk")}>
                              {prettyEnum(cond.status) || "High risk"}
                            </StatusPill>
                          </div>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">No active conditions</span>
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
              {pagination.total === 1 ? "case" : "cases"}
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
