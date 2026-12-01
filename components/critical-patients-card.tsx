"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ShieldAlert, AlertCircle, ChevronRight, ShieldCheck, Stethoscope, ArrowRight } from "lucide-react"

import { Panel, SkeletonRows } from "@/components/dashboard/kit"
import { getHighRiskPatients } from "@/lib/api"

// Show up to this many on the dashboard; the rest live on the High-Risk page.
const MAX_SHOWN = 50

export function CriticalPatientsCard() {
    const { data, isLoading, isError, error } = useQuery({
        queryKey: ["critical-patients", MAX_SHOWN],
        queryFn: () => getHighRiskPatients(1, MAX_SHOWN),
        staleTime: 60 * 1000,
    })

    const patients = data?.data?.patients ?? []
    const total = data?.data?.pagination?.total ?? 0

    return (
        <Panel
            title={
                <span className="flex items-center gap-2">
                    Critical patients
                    {total > 0 && (
                        <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-red-700 ring-1 ring-inset ring-red-200">
                            {total}
                        </span>
                    )}
                </span>
            }
            description="Patients with an active critical condition"
            icon={ShieldAlert}
            action={
                total > MAX_SHOWN ? (
                    <Link
                        href="/dashboard/high-risk"
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                    >
                        View all <ArrowRight className="h-3 w-3" />
                    </Link>
                ) : undefined
            }
        >
            {isLoading ? (
                <SkeletonRows rows={3} />
            ) : isError ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-red-200 bg-red-50/40 px-6 py-8 text-center">
                    <AlertCircle className="h-6 w-6 text-red-500" />
                    <p className="mt-2 text-sm font-medium">Failed to load critical patients</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{(error as Error)?.message}</p>
                </div>
            ) : patients.length === 0 ? (
                <div className="flex items-center gap-3 rounded-xl border border-brand-green/25 bg-brand-green/[0.07] px-4 py-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-green-ink shadow-sm ring-1 ring-brand-green/25">
                        <ShieldCheck className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">No critical patients</p>
                        <p className="text-xs text-muted-foreground">None of your patients currently have a critical condition.</p>
                    </div>
                </div>
            ) : (
                <div className="-mx-2 flex max-h-[420px] flex-col overflow-y-auto">
                    {patients.map((pat: any) => {
                        const criticalConditions = (pat.conditions || []).filter((c: any) => c.status === "CRITICAL")
                        const doctor = criticalConditions.find((c: any) => c.doctor)?.doctor
                        return (
                            <Link
                                key={pat.id}
                                href={`/dashboard/patients?mobile=${pat.mobileNumber}`}
                                className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-red-50/60"
                            >
                                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-semibold text-red-700 ring-1 ring-red-200">
                                    {pat.name?.slice(0, 2).toUpperCase() || "??"}
                                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-baseline gap-2">
                                        <p className="truncate text-sm font-medium leading-tight text-foreground">{pat.name}</p>
                                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{pat.mobileNumber}</span>
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                        {criticalConditions.slice(0, 3).map((c: any) => (
                                            <span key={c.id} className="rounded-md bg-red-50 px-1.5 py-px text-[11px] font-medium text-red-700 ring-1 ring-inset ring-red-200/70">
                                                {c.disease?.name || `Disease #${c.diseaseId}`}
                                            </span>
                                        ))}
                                        {criticalConditions.length > 3 && (
                                            <span className="text-[11px] text-muted-foreground">+{criticalConditions.length - 3} more</span>
                                        )}
                                        {doctor && (
                                            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                                <Stethoscope className="h-3 w-3" /> {doctor.name}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-red-500" />
                            </Link>
                        )
                    })}
                </div>
            )}
        </Panel>
    )
}
