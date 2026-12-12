"use client"

import { useState } from "react"
import ReactMarkdown from "react-markdown"
import { useQuery } from "@tanstack/react-query"
import {
    Sparkles, RefreshCw, AlertCircle, ShieldAlert, ShieldCheck,
    Shield, HeartPulse, HelpCircle, ChevronDown, AlertTriangle, ArrowUpCircle,
    CircleDot, Lightbulb, ListChecks, FileText, Download,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/dashboard/kit"
import { cn } from "@/lib/utils"
import { getHospitalAiOverview, getHospitalMe, type PopulationStatus } from "@/lib/api"

const STATUS_CONFIG: Record<PopulationStatus, {
    label: string; banner: string; chip: string; accent: string; icon: React.ElementType
}> = {
    CRITICAL: { label: "Critical", banner: "border-red-200 bg-gradient-to-br from-red-50 to-white", chip: "bg-red-100 text-red-700 ring-red-200", accent: "bg-red-500", icon: ShieldAlert },
    NEEDS_ATTENTION: { label: "Needs attention", banner: "border-amber-200 bg-gradient-to-br from-amber-50 to-white", chip: "bg-amber-100 text-amber-800 ring-amber-200", accent: "bg-amber-500", icon: AlertCircle },
    STABLE: { label: "Stable", banner: "border-brand-green/30 bg-gradient-to-br from-brand-green/10 to-white", chip: "bg-brand-green/15 text-brand-green-ink ring-brand-green/30", accent: "bg-brand-green", icon: Shield },
    HEALTHY: { label: "Healthy", banner: "border-brand-blue/25 bg-gradient-to-br from-brand-blue/10 to-white", chip: "bg-brand-blue/10 text-brand-deep ring-brand-blue/25", accent: "bg-brand-blue", icon: ShieldCheck },
    UNKNOWN: { label: "Unknown", banner: "border-border bg-brand-mist", chip: "bg-secondary text-muted-foreground ring-border", accent: "bg-slate-400", icon: HelpCircle },
}

const PRIORITY_CONFIG: Record<string, { className: string; icon: React.ElementType }> = {
    URGENT: { className: "bg-red-50 text-red-700 ring-red-200", icon: AlertTriangle },
    IMPORTANT: { className: "bg-amber-50 text-amber-700 ring-amber-200", icon: ArrowUpCircle },
    ROUTINE: { className: "bg-secondary text-slate-600 ring-slate-200", icon: CircleDot },
}

const markdownComponents = {
    h1: ({ node, ...props }: any) => <h1 className="text-base font-semibold text-foreground mt-4 mb-2 first:mt-0" {...props} />,
    h2: ({ node, ...props }: any) => <h2 className="text-[15px] font-semibold text-foreground mt-4 mb-1.5 first:mt-0" {...props} />,
    h3: ({ node, ...props }: any) => <h3 className="text-sm font-semibold text-foreground mt-3 mb-1" {...props} />,
    p: ({ node, ...props }: any) => <p className="text-sm leading-relaxed text-muted-foreground mb-2" {...props} />,
    ul: ({ node, ...props }: any) => <ul className="list-disc pl-5 space-y-1 mb-3 marker:text-slate-300" {...props} />,
    ol: ({ node, ...props }: any) => <ol className="list-decimal pl-5 space-y-1 mb-3 marker:text-slate-400" {...props} />,
    li: ({ node, ...props }: any) => <li className="text-sm leading-relaxed text-muted-foreground" {...props} />,
    table: ({ node, ...props }: any) => <div className="my-3 overflow-x-auto rounded-lg border border-border"><table className="w-full text-sm border-collapse" {...props} /></div>,
    th: ({ node, ...props }: any) => <th className="border-b border-border px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground bg-brand-mist" {...props} />,
    td: ({ node, ...props }: any) => <td className="border-b border-border px-3 py-2 last:border-b-0" {...props} />,
    strong: ({ node, ...props }: any) => <strong className="font-semibold text-foreground" {...props} />,
}

function SectionLabel({ icon: Icon, children, className }: { icon: React.ElementType; children: React.ReactNode; className?: string }) {
    return (
        <div className={cn("mb-2.5 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground", className)}>
            <Icon className="h-3.5 w-3.5" /> {children}
        </div>
    )
}

export function HospitalOverviewCard() {
    const [showFull, setShowFull] = useState(false)
    const [isPrinting, setIsPrinting] = useState(false)

    const hospitalMeQuery = useQuery({
        queryKey: ["hospital-me"],
        queryFn: getHospitalMe,
    })

    const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
        queryKey: ["hospital-ai-overview"],
        queryFn: getHospitalAiOverview,
        // The LLM call is slow and costs tokens — cache aggressively and don't
        // refetch on tab focus. The user can regenerate on demand.
        staleTime: 10 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: 1,
    })

    const overview = data?.data
    const status = STATUS_CONFIG[overview?.status ?? "UNKNOWN"] ?? STATUS_CONFIG.UNKNOWN
    const StatusIcon = status.icon

    function resolveHospital() {
        if (hospitalMeQuery.data?.data) return hospitalMeQuery.data.data
        try {
            const stored = localStorage.getItem("hospitalInfo")
            if (stored) return JSON.parse(stored)
        } catch {}
        return undefined
    }

    async function handleDownloadOverview() {
        if (!overview) return
        setIsPrinting(true)
        try {
            const { downloadHospitalOverview } = await import("@/lib/hospital-overview-report")
            if (!downloadHospitalOverview(overview, resolveHospital())) {
                toast.error("Couldn't open the overview report", {
                    description: "Allow pop-ups for this site, then try again.",
                })
            }
        } catch (err) {
            toast.error("Couldn't build the overview report", {
                description: err instanceof Error ? err.message : undefined,
            })
        } finally {
            setIsPrinting(false)
        }
    }

    return (
        <Panel
            title={
                <span className="flex items-center gap-2">
                    AI patient overview
                    <span className="rounded-full bg-brand-blue/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-blue">AI</span>
                </span>
            }
            description="Auto-generated summary of your entire patient population"
            icon={Sparkles}
            action={
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={handleDownloadOverview}
                        disabled={!overview || isLoading || isError || isPrinting}
                        aria-label="Download / Print"
                    >
                        <Download className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{isPrinting ? "Preparing..." : "Download / Print"}</span>
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => refetch()}
                        disabled={isFetching}
                    >
                        <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
                        <span className="hidden sm:inline">{isLoading ? "Analyzing" : "Regenerate"}</span>
                    </Button>
                </div>
            }
        >
            {isLoading ? (
                <div className="space-y-5" aria-busy="true">
                    <div className="rounded-xl border border-border bg-brand-mist/60 p-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Sparkles className="h-4 w-4 animate-pulse text-brand-blue" />
                            Analyzing your patient population… this can take a few seconds.
                        </div>
                        <Skeleton className="mt-4 h-4 w-11/12" />
                        <Skeleton className="mt-2 h-4 w-2/3" />
                    </div>
                    <div className="space-y-2.5">
                        <Skeleton className="h-3 w-24" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                        <Skeleton className="h-4 w-3/4" />
                    </div>
                </div>
            ) : isError ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-red-200 bg-red-50/40 px-6 py-10 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-red-600 shadow-sm ring-1 ring-red-200">
                        <AlertCircle className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-medium text-foreground">Couldn&apos;t generate the overview</p>
                    <p className="mt-1 max-w-md text-xs text-muted-foreground">{(error as Error)?.message}</p>
                    <Button variant="outline" size="sm" className="mt-4 gap-1.5" onClick={() => refetch()}>
                        <RefreshCw className="h-3.5 w-3.5" /> Try again
                    </Button>
                </div>
            ) : overview ? (
                <div className="space-y-6">
                    {/* Headline + status */}
                    <div className={cn("relative overflow-hidden rounded-xl border p-4 md:p-5", status.banner)}>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", status.chip)}>
                                <StatusIcon className="h-3.5 w-3.5" />
                                {status.label}
                            </span>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span className="inline-flex items-center gap-1"><HeartPulse className="h-3.5 w-3.5" /> {overview.stats.activePatients} active</span>
                                <span className="h-3 w-px bg-border" />
                                <span className="inline-flex items-center gap-1"><ShieldAlert className="h-3.5 w-3.5 text-amber-500" /> {overview.stats.highRiskPatients} high risk</span>
                            </div>
                        </div>
                        {overview.headline && (
                            <p className="font-display mt-3 text-[17px] font-medium leading-snug tracking-[-0.01em] text-foreground">
                                {overview.headline}
                            </p>
                        )}
                    </div>

                    {/* Key insights */}
                    {overview.keyInsights.length > 0 && (
                        <div>
                            <SectionLabel icon={Lightbulb}>Key insights</SectionLabel>
                            <ul className="space-y-2">
                                {overview.keyInsights.map((item, i) => (
                                    <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-foreground/80">
                                        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-blue" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Concerns */}
                    {overview.concerns.length > 0 && (
                        <div className="rounded-xl border border-red-200 bg-red-50/50 p-4">
                            <SectionLabel icon={AlertCircle} className="text-red-700">Concerns</SectionLabel>
                            <ul className="space-y-2">
                                {overview.concerns.map((item, i) => (
                                    <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-foreground/80">
                                        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Recommended actions */}
                    {overview.recommendedActions.length > 0 && (
                        <div>
                            <SectionLabel icon={ListChecks}>Recommended actions</SectionLabel>
                            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                                {overview.recommendedActions.map((a, i) => {
                                    const p = PRIORITY_CONFIG[a.priority] ?? PRIORITY_CONFIG.ROUTINE
                                    const PIcon = p.icon
                                    return (
                                        <li key={i} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-3">
                                            <span className={cn("inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset sm:mt-0.5 sm:w-[92px] sm:justify-center", p.className)}>
                                                <PIcon className="h-3 w-3" />
                                                {a.priority}
                                            </span>
                                            <span className="text-sm leading-relaxed text-foreground/85">{a.action}</span>
                                        </li>
                                    )
                                })}
                            </ul>
                        </div>
                    )}

                    {/* Full briefing (collapsible) */}
                    {overview.summaryMarkdown && (
                        <div className="overflow-hidden rounded-xl border border-border bg-brand-mist/50">
                            <button
                                type="button"
                                onClick={() => setShowFull((v) => !v)}
                                aria-expanded={showFull}
                                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-brand-mist"
                            >
                                <span className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-muted-foreground" />
                                    Full briefing
                                </span>
                                <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", showFull && "rotate-180")} />
                            </button>
                            {showFull && (
                                <div className="max-w-none border-t border-border bg-white px-4 py-4">
                                    <ReactMarkdown components={markdownComponents}>
                                        {overview.summaryMarkdown}
                                    </ReactMarkdown>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : null}
        </Panel>
    )
}
