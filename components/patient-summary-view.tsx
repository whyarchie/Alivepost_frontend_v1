"use client"

import ReactMarkdown from "react-markdown"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import {
    ShieldAlert, AlertCircle, Shield, CheckCircle2, HelpCircle,
    TrendingDown, TrendingUp, Minus, Activity, ArrowUpCircle, AlertTriangle, CircleDot,
    CalendarRange, BarChart3, FileText, ListChecks,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
    ChartContainer, ChartTooltip, ChartTooltipContent,
    ChartLegend, ChartLegendContent, type ChartConfig,
} from "@/components/ui/chart"
import type { PatientSummary, PatientStatus, PatientTrend } from "@/lib/api"
import { CHART_AXIS_TICK, CHART_GRID_STROKE } from "@/components/dashboard/kit"
import { computeSummaryMetrics, formatDelta, formatPct, type SummaryMetrics } from "@/lib/patient-summary-metrics"

// ── Status / trend visual config ─────────────────────────────────
export const STATUS_CONFIG: Record<PatientStatus, {
    label: string; banner: string; chip: string; icon: React.ElementType
}> = {
    CRITICAL: { label: "Critical", banner: "border-red-200 bg-red-50/70", chip: "bg-white text-red-700 ring-red-200", icon: ShieldAlert },
    WATCH: { label: "Watch", banner: "border-amber-200 bg-amber-50/70", chip: "bg-white text-amber-700 ring-amber-200", icon: AlertCircle },
    STABLE: { label: "Stable", banner: "border-emerald-200 bg-emerald-50/70", chip: "bg-white text-emerald-700 ring-emerald-200", icon: Shield },
    RECOVERED: { label: "Recovered", banner: "border-blue-200 bg-blue-50/70", chip: "bg-white text-blue-700 ring-blue-200", icon: CheckCircle2 },
    UNKNOWN: { label: "Unknown", banner: "border-border bg-brand-mist", chip: "bg-white text-slate-600 ring-slate-200", icon: HelpCircle },
}

const TREND_CONFIG: Record<PatientTrend, { label: string; className: string; icon: React.ElementType }> = {
    DECLINING: { label: "Declining", className: "text-red-600", icon: TrendingDown },
    FLAT: { label: "Flat", className: "text-amber-700", icon: Minus },
    IMPROVING: { label: "Improving", className: "text-brand-green-ink", icon: TrendingUp },
    INSUFFICIENT_DATA: { label: "Insufficient data", className: "text-muted-foreground", icon: HelpCircle },
}

const PRIORITY_CONFIG: Record<string, { className: string; icon: React.ElementType }> = {
    URGENT: { className: "bg-red-50 text-red-700 ring-red-200", icon: AlertTriangle },
    IMPORTANT: { className: "bg-amber-50 text-amber-700 ring-amber-200", icon: ArrowUpCircle },
    ROUTINE: { className: "bg-secondary text-slate-600 ring-slate-200", icon: CircleDot },
}

const markdownComponents = {
    h1: ({ node, ...props }: any) => <h1 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground mt-6 mb-3 first:mt-0" {...props} />,
    h2: ({ node, ...props }: any) => <h2 className="font-display text-base font-semibold text-foreground mt-5 mb-2" {...props} />,
    h3: ({ node, ...props }: any) => <h3 className="text-sm font-semibold text-foreground mt-4 mb-1" {...props} />,
    p: ({ node, ...props }: any) => <p className="text-sm text-muted-foreground mb-2" {...props} />,
    ul: ({ node, ...props }: any) => <ul className="list-disc list-inside space-y-1 mb-3" {...props} />,
    ol: ({ node, ...props }: any) => <ol className="list-decimal list-inside space-y-1 mb-3" {...props} />,
    li: ({ node, ...props }: any) => <li className="text-sm text-muted-foreground" {...props} />,
    table: ({ node, ...props }: any) => <table className="w-full text-sm border-collapse my-3 overflow-hidden rounded-lg" {...props} />,
    th: ({ node, ...props }: any) => <th className="border border-border px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground bg-brand-mist" {...props} />,
    td: ({ node, ...props }: any) => <td className="border border-border px-3 py-2" {...props} />,
    blockquote: ({ node, ...props }: any) => <blockquote className="border-l-4 border-brand-blue pl-4 italic text-muted-foreground my-3" {...props} />,
    code: ({ node, ...props }: any) => <code className="bg-brand-mist px-1.5 py-0.5 rounded text-xs font-mono" {...props} />,
}

const shortDate = (t: number | string) =>
    new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
const longDate = (t: number | string) =>
    new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

function Panel({ icon: Icon, title, aside, children }: {
    icon: React.ElementType; title: string; aside?: React.ReactNode; children: React.ReactNode
}) {
    return (
        <div className="rounded-2xl border border-border bg-card p-4 md:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Icon className="h-4 w-4 text-brand-blue" />
                    {title}
                </div>
                {aside}
            </div>
            {children}
        </div>
    )
}

function StatTile({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
    return (
        <div className="rounded-xl border border-border bg-card px-3.5 py-3">
            <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{value}</div>
            {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
        </div>
    )
}

// ── Recovery trajectory: one line per condition on a shared time axis ──
function TrajectoryChart({ m }: { m: SummaryMetrics }) {
    const plotted = m.series.filter((s) => s.points.length > 0)
    const rows = new Map<number, Record<string, number>>()
    for (const s of plotted) {
        for (const p of s.points) {
            const row = rows.get(p.time) ?? { time: p.time }
            row[s.key] = p.recovery
            rows.set(p.time, row)
        }
    }
    const data = Array.from(rows.values()).sort((a, b) => a.time - b.time)
    const config = Object.fromEntries(plotted.map((s) => [s.key, { label: s.name, color: s.color }])) satisfies ChartConfig

    if (m.readings < 2) {
        return (
            <p className="py-6 text-center text-sm text-muted-foreground">
                {m.readings === 1
                    ? "Only one recovery reading recorded — not enough to plot a trend."
                    : "No recovery percentages recorded yet."}
            </p>
        )
    }

    return (
        <ChartContainer config={config} className="aspect-auto h-[240px] w-full">
            <LineChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
                <CartesianGrid vertical={false} stroke={CHART_GRID_STROKE} />
                <XAxis
                    dataKey="time"
                    type="number"
                    scale="time"
                    domain={["dataMin", "dataMax"]}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={28}
                    tick={CHART_AXIS_TICK}
                    tickFormatter={shortDate}
                />
                <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    width={40}
                    tick={CHART_AXIS_TICK}
                    tickFormatter={(v) => `${v}%`}
                />
                <ChartTooltip
                    cursor={{ stroke: "#9aa5b5", strokeWidth: 1 }}
                    content={
                        <ChartTooltipContent
                            labelFormatter={(_, payload) => longDate(payload?.[0]?.payload?.time)}
                            formatter={(value, name) => (
                                <div className="flex w-full items-center justify-between gap-3">
                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                        <span className="h-2 w-2 rounded-full" style={{ background: config[name as string]?.color }} />
                                        {config[name as string]?.label}
                                    </span>
                                    <span className="font-mono font-medium tabular-nums text-foreground">{value}%</span>
                                </div>
                            )}
                        />
                    }
                />
                {plotted.map((s) => (
                    <Line
                        key={s.key}
                        dataKey={s.key}
                        type="monotone"
                        stroke={`var(--color-${s.key})`}
                        strokeWidth={2}
                        dot={{ r: 4, strokeWidth: 2, stroke: "#fff", fill: `var(--color-${s.key})` }}
                        activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
                        connectNulls
                        isAnimationActive={false}
                    />
                ))}
                {plotted.length > 1 && <ChartLegend content={<ChartLegendContent />} />}
            </LineChart>
        </ChartContainer>
    )
}

// ── Latest recovery per condition: labelled horizontal bars on a 0–100 track ──
function LatestRecoveryBars({ m }: { m: SummaryMetrics }) {
    const rows = m.series.filter((s) => s.latest !== null)
    if (rows.length === 0) {
        return <p className="py-4 text-center text-sm text-muted-foreground">No recovery readings yet.</p>
    }
    return (
        <ul className="space-y-3">
            {rows.map((s) => (
                <li key={s.key} title={`${s.name}: ${formatPct(s.latest)} (first ${formatPct(s.first)})`}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5 text-foreground">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
                            <span className="truncate">{s.name}</span>
                        </span>
                        <span className="shrink-0 tabular-nums">
                            <span className="font-semibold text-foreground">{formatPct(s.latest)}</span>
                            {s.change !== null && (
                                <span className="ml-2 text-xs text-muted-foreground">{formatDelta(s.change)}</span>
                            )}
                        </span>
                    </div>
                    <div className="relative h-2.5 w-full overflow-hidden rounded bg-slate-100">
                        <div className="h-full rounded" style={{ width: `${s.latest}%`, background: s.color }} />
                        {s.first !== null && s.change !== null && (
                            <span
                                className="absolute top-0 h-full w-[2px] bg-slate-700/60"
                                style={{ left: `calc(${s.first}% - 1px)` }}
                                aria-label={`First reading ${formatPct(s.first)}`}
                            />
                        )}
                    </div>
                </li>
            ))}
            <li className="flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
                <span className="inline-block h-3 w-[2px] bg-slate-700/60" /> marks the first reading
            </li>
        </ul>
    )
}

// ── Treatment timeline: one bar per condition from start to end (or today) ──
function TreatmentTimeline({ m }: { m: SummaryMetrics }) {
    if (!m.timeline.length || m.timelineStart === null || m.timelineEnd === null) {
        return <p className="py-4 text-center text-sm text-muted-foreground">No conditions recorded under this hospital.</p>
    }
    const span = Math.max(1, m.timelineEnd - m.timelineStart)
    const pos = (t: number) => ((t - m.timelineStart!) / span) * 100
    const todayPos = pos(Math.min(m.today, m.timelineEnd))
    return (
        <div>
            <div className="space-y-2.5">
                {m.timeline.map((r) => {
                    const left = pos(r.start)
                    const width = Math.max(1.2, pos(r.end) - left)
                    const status = STATUS_CONFIG[r.status as PatientStatus] ?? STATUS_CONFIG.UNKNOWN
                    return (
                        <div key={r.key} className="grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3">
                            <div className="min-w-0">
                                <div className="truncate text-sm text-foreground">{r.name}</div>
                                <div className="text-[11px] text-muted-foreground">
                                    {status.label} · {r.medicines} med{r.medicines === 1 ? "" : "s"} · {r.checkIns} check-in{r.checkIns === 1 ? "" : "s"}
                                </div>
                            </div>
                            <div className="relative h-5 rounded bg-slate-50">
                                <div
                                    className={cn("absolute top-0.5 h-4 rounded", r.ongoing && "rounded-r-none")}
                                    style={{
                                        left: `${left}%`,
                                        width: `${width}%`,
                                        background: r.color,
                                        backgroundImage: r.ongoing
                                            ? "repeating-linear-gradient(45deg, rgba(255,255,255,.35) 0 3px, transparent 3px 7px)"
                                            : undefined,
                                    }}
                                    title={`${r.name}: ${longDate(r.start)} – ${r.ongoing ? "ongoing" : longDate(r.end)}`}
                                />
                                <span className="absolute -top-0.5 h-6 w-px bg-slate-800/70" style={{ left: `${todayPos}%` }} />
                            </div>
                        </div>
                    )
                })}
            </div>
            <div className="mt-2 grid grid-cols-[minmax(0,9rem)_1fr] gap-3 text-[11px] text-muted-foreground">
                <span />
                <div className="flex justify-between">
                    <span>{longDate(m.timelineStart)}</span>
                    <span>Today</span>
                </div>
            </div>
        </div>
    )
}

export function PatientSummaryView({ summary, patient }: { summary: PatientSummary; patient?: any }) {
    const status = STATUS_CONFIG[summary.status] ?? STATUS_CONFIG.UNKNOWN
    const trend = TREND_CONFIG[summary.trend] ?? TREND_CONFIG.INSUFFICIENT_DATA
    const StatusIcon = status.icon
    const TrendIcon = trend.icon
    const m = computeSummaryMetrics(summary, patient)

    return (
        <div className="space-y-4">
            {/* ── Status banner ───────────────────────────────── */}
            <div className={cn("rounded-2xl border p-4 md:p-5", status.banner)}>
                <div className="flex flex-wrap items-center gap-3">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset", status.chip)}>
                        <StatusIcon className="h-4 w-4" />
                        {status.label}
                    </span>
                    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", trend.className)}>
                        <TrendIcon className="h-4 w-4" />
                        {trend.label}
                    </span>
                </div>
                {summary.statusReason && (
                    <p className="mt-2 text-sm text-foreground/80">{summary.statusReason}</p>
                )}
            </div>

            {/* ── KPI tiles ───────────────────────────────────── */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatTile label="Latest recovery" value={formatPct(m.latestAverage)} hint={m.series.length > 1 ? "avg. across conditions" : "most recent reading"} />
                <StatTile label="Change" value={formatDelta(m.changeAverage)} hint="since first reading" />
                <StatTile label="Conditions" value={`${m.activeConditions}/${m.totalConditions}`} hint={`active · ${m.medicines} medicine${m.medicines === 1 ? "" : "s"}`} />
                <StatTile
                    label="Actions"
                    value={summary.recommendedActions.length}
                    hint={m.priorityCounts.URGENT > 0 ? <span className="font-medium text-red-700">{m.priorityCounts.URGENT} urgent</span> : `${m.readings} reading${m.readings === 1 ? "" : "s"} logged`}
                />
            </div>

            {/* ── Critical info ───────────────────────────────── */}
            {summary.criticalInfo.length > 0 && (
                <div className="rounded-2xl border border-red-200 bg-red-50/50 p-4 md:p-5">
                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-700">
                        <AlertCircle className="h-4 w-4" />
                        Critical Information
                    </div>
                    <ul className="space-y-1.5">
                        {summary.criticalInfo.map((item, i) => (
                            <li key={i} className="flex gap-2 text-sm text-foreground/80">
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                                {item}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* ── Charts ──────────────────────────────────────── */}
            <Panel icon={Activity} title="Recovery trajectory" aside={<span className="text-xs text-muted-foreground">% recovered over time</span>}>
                <TrajectoryChart m={m} />
            </Panel>

            <div className="grid gap-4 md:grid-cols-2">
                <Panel icon={BarChart3} title="Latest recovery by condition">
                    <LatestRecoveryBars m={m} />
                </Panel>
                <Panel icon={CalendarRange} title="Treatment timeline" aside={<span className="text-xs text-muted-foreground">striped = ongoing</span>}>
                    <TreatmentTimeline m={m} />
                </Panel>
            </div>

            {/* ── Recommended actions ─────────────────────────── */}
            {summary.recommendedActions.length > 0 && (
                <Panel
                    icon={ListChecks}
                    title="Recommended actions"
                    aside={
                        <div className="flex gap-1.5">
                            {(["URGENT", "IMPORTANT", "ROUTINE"] as const).map((p) =>
                                m.priorityCounts[p] > 0 ? (
                                    <span key={p} className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset", PRIORITY_CONFIG[p].className)}>
                                        {m.priorityCounts[p]} {p.toLowerCase()}
                                    </span>
                                ) : null
                            )}
                        </div>
                    }
                >
                    <ul className="space-y-2">
                        {summary.recommendedActions.map((a, i) => {
                            const p = PRIORITY_CONFIG[a.priority] ?? PRIORITY_CONFIG.ROUTINE
                            const PIcon = p.icon
                            return (
                                <li key={i} className="flex items-start gap-2.5">
                                    <span className={cn("mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset", p.className)}>
                                        <PIcon className="h-3 w-3" />
                                        {a.priority}
                                    </span>
                                    <span className="text-sm text-foreground/80">{a.action}</span>
                                </li>
                            )
                        })}
                    </ul>
                </Panel>
            )}

            {/* ── Full narrative (collapsed — charts lead) ────── */}
            {summary.summaryMarkdown && (
                <details className="group rounded-2xl border border-border bg-brand-mist/60">
                    <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-sm font-semibold text-foreground">
                        <FileText className="h-4 w-4 text-brand-blue" />
                        Full clinical narrative
                        <span className="ml-auto text-xs font-normal text-muted-foreground group-open:hidden">Show</span>
                        <span className="ml-auto hidden text-xs font-normal text-muted-foreground group-open:inline">Hide</span>
                    </summary>
                    <div className="prose prose-sm dark:prose-invert max-w-none px-5 pb-5">
                        <ReactMarkdown components={markdownComponents}>{summary.summaryMarkdown}</ReactMarkdown>
                    </div>
                </details>
            )}
        </div>
    )
}
