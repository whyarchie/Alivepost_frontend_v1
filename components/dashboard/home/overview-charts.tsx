"use client"

import { format } from "date-fns"
import { Activity, CalendarCheck, ChartPie, Pill, TrendingUp } from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  XAxis,
  YAxis,
} from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { DashboardChartsResponse } from "@/lib/api"
import {
  BRAND,
  CHART_AXIS_TICK,
  CHART_GRID_STROKE,
  CHART_SERIES,
  Panel,
  STATUS_COLORS,
} from "@/components/dashboard/kit"

type Charts = DashboardChartsResponse["data"]

/** Neutral track / placeholder colour for gauges and empty donuts. */
const TRACK = "#EEF2F7"

/* ───────────────────────── Small shared bits ───────────────────────── */

function ChartEmpty({ icon: Icon, title, hint, className }: {
  icon: React.ElementType
  title: string
  hint?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex h-full min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-brand-mist/60 px-6 text-center",
        className
      )}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-muted-foreground shadow-sm ring-1 ring-border">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <p className="mt-3 text-sm font-medium text-foreground">{title}</p>
      {hint && <p className="mt-0.5 max-w-xs text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function LegendRow({ color, label, value, total }: { color: string; label: string; value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div className="flex items-center gap-2.5 text-[13px]">
      <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: color }} />
      <span className="min-w-0 flex-1 truncate text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums text-foreground">{value}</span>
      <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{pct}%</span>
    </div>
  )
}

function DonutSkeleton() {
  return (
    <div className="flex flex-col items-center gap-5">
      <Skeleton className="h-[160px] w-[160px] rounded-full" />
      <div className="w-full space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
  )
}

function Donut({
  data,
  total,
  caption,
  config,
}: {
  data: { name: string; value: number; fill: string }[]
  total: number
  caption: string
  config: ChartConfig
}) {
  const display = total > 0 ? data : [{ name: "None", value: 1, fill: TRACK }]
  return (
    <div className="relative mx-auto h-[168px] w-[168px]">
      <ChartContainer config={config} className="aspect-square h-full w-full">
        <PieChart>
          {total > 0 && <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />}
          <Pie
            data={display}
            dataKey="value"
            nameKey="name"
            innerRadius={64}
            outerRadius={80}
            paddingAngle={display.length > 1 ? 2 : 0}
            cornerRadius={4}
            stroke="none"
            isAnimationActive={false}
          >
            {display.map((d, i) => (
              <Cell key={i} fill={d.fill} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[26px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{total}</span>
        <span className="mt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{caption}</span>
      </div>
    </div>
  )
}

/* ───────────────────────── Active conditions ───────────────────────── */

export function ActiveConditionsPanel({ data, loading, className }: { data: Charts["activeConditions"]; loading: boolean; className?: string }) {
  const rows = [
    { name: "Stable", value: data.stable, fill: STATUS_COLORS.stable },
    { name: "Critical", value: data.critical, fill: STATUS_COLORS.critical },
    { name: "Recovered", value: data.recovered, fill: STATUS_COLORS.recovered },
  ]
  const total = rows.reduce((s, r) => s + r.value, 0)
  const config = {
    Stable: { label: "Stable", color: STATUS_COLORS.stable },
    Critical: { label: "Critical", color: STATUS_COLORS.critical },
    Recovered: { label: "Recovered", color: STATUS_COLORS.recovered },
  } satisfies ChartConfig

  return (
    <Panel title="Active conditions" description="Current status of tracked conditions" icon={ChartPie} className={className}>
      {loading ? (
        <DonutSkeleton />
      ) : (
        <div className="flex flex-col gap-5">
          <Donut data={rows.filter((r) => r.value > 0)} total={total} caption="Conditions" config={config} />
          <div className="space-y-2">
            {rows.map((r) => (
              <LegendRow key={r.name} color={r.fill} label={r.name} value={r.value} total={total} />
            ))}
          </div>
        </div>
      )}
    </Panel>
  )
}

/* ───────────────────────── Medication adherence ───────────────────────── */

export function AdherencePanel({ data, loading, className }: { data: Charts["medicationAdherence"]; loading: boolean; className?: string }) {
  const rate = data.complianceRate ?? 0
  const color = rate >= 80 ? BRAND.green : rate >= 50 ? BRAND.amber : BRAND.red
  const label = rate >= 80 ? "On track" : rate >= 50 ? "Needs attention" : "Low adherence"
  const total = data.taken + data.missed
  const hasData = total > 0

  return (
    <Panel title="Medication adherence" description="Doses taken vs. missed" icon={Pill} className={className}>
      {loading ? (
        <DonutSkeleton />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="relative mx-auto h-[168px] w-[168px]">
            <ChartContainer config={{}} className="aspect-square h-full w-full">
              <RadialBarChart
                innerRadius={68}
                outerRadius={82}
                barSize={14}
                data={[{ name: "Compliance", value: rate, fill: color }]}
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar background={{ fill: TRACK }} dataKey="value" cornerRadius={8} isAnimationActive={false} />
              </RadialBarChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[26px] font-semibold leading-none tracking-[-0.04em] tabular-nums">
                {rate}%
              </span>
              <span className="mt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                {hasData ? label : "No doses yet"}
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <LegendRow color={STATUS_COLORS.stable} label="Taken" value={data.taken} total={total} />
            <LegendRow color={STATUS_COLORS.critical} label="Missed" value={data.missed} total={total} />
          </div>
        </div>
      )}
    </Panel>
  )
}

/* ───────────────────────── Follow-up statuses ───────────────────────── */

function followUpColor(status: string, idx: number) {
  const s = status.toLowerCase()
  if (/(success|complete|done|answered|responded)/.test(s)) return STATUS_COLORS.stable
  if (/(miss|fail|no.?answer|unreach|cancel)/.test(s)) return STATUS_COLORS.critical
  if (/(pending|progress|retry)/.test(s)) return STATUS_COLORS.warning
  if (/(schedul|upcoming|queued)/.test(s)) return BRAND.blue
  return CHART_SERIES[(idx + 2) % CHART_SERIES.length]
}

function titleCase(s: string) {
  return s
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function FollowUpPanel({ data, loading, className }: { data: Charts["followUpStatuses"]; loading: boolean; className?: string }) {
  const rows = (data || []).map((f, i) => ({ name: titleCase(f.status), value: f.count, fill: followUpColor(f.status, i) }))
  const total = rows.reduce((s, r) => s + r.value, 0)
  const config = Object.fromEntries(rows.map((r) => [r.name, { label: r.name, color: r.fill }])) satisfies ChartConfig

  return (
    <Panel title="Follow-up statuses" description="Patient check-in responses" icon={CalendarCheck} className={className}>
      {loading ? (
        <DonutSkeleton />
      ) : rows.length === 0 ? (
        <ChartEmpty icon={CalendarCheck} title="No follow-ups yet" hint="Check-in results will appear here." className="min-h-[248px]" />
      ) : (
        <div className="flex flex-col gap-5">
          <Donut data={rows} total={total} caption="Follow-ups" config={config} />
          <div className="space-y-2">
            {rows.map((r) => (
              <LegendRow key={r.name} color={r.fill} label={r.name} value={r.value} total={total} />
            ))}
          </div>
        </div>
      )}
    </Panel>
  )
}

/* ───────────────────────── Top diseases ───────────────────────── */

export function TopDiseasesPanel({ data, loading, className }: { data: Charts["topDiseases"]; loading: boolean; className?: string }) {
  const rows = data || []
  const max = Math.max(1, ...rows.map((r) => r.count))

  return (
    <Panel title="Top diseases" description="Most frequently diagnosed conditions" icon={Activity} className={className}>
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3.5 w-1/3" />
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <ChartEmpty icon={Activity} title="No diagnoses yet" hint="Diseases will rank here once patients are enrolled." />
      ) : (
        <ol className="space-y-4">
          {rows.map((r, i) => (
            <li key={r.disease}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="w-4 shrink-0 text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                  <span className="truncate font-medium text-foreground">{r.disease}</span>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  <span className="font-semibold text-foreground">{r.count}</span> {r.count === 1 ? "patient" : "patients"}
                </span>
              </div>
              <div className="mt-2 ml-6 h-2 overflow-hidden rounded-full" style={{ backgroundColor: TRACK }}>
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{ width: `${(r.count / max) * 100}%`, backgroundColor: i === 0 ? BRAND.blue : `${BRAND.blue}B3` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

/* ───────────────────────── Recovery trend ───────────────────────── */

const recoveryConfig = {
  recovery: { label: "Avg. recovery (%)", color: BRAND.blue },
} satisfies ChartConfig

export function RecoveryTrendPanel({ data, loading, className }: { data: Charts["recoveryTrend"]; loading: boolean; className?: string }) {
  const rows = (data || []).map((r) => {
    let date = r.date
    try {
      date = format(new Date(r.date), "dd MMM")
    } catch {}
    return { date, recovery: r.averageRecovery }
  })
  const latest = rows.length ? rows[rows.length - 1].recovery : null

  return (
    <Panel
      title="Patient recovery over time"
      description="Average recovery (%) across recent dates"
      icon={TrendingUp}
      className={className}
      action={
        latest != null ? (
          <div className="text-right">
            <p className="font-display text-xl font-semibold leading-none tracking-[-0.03em] tabular-nums">
              {Math.round(latest)}%
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">latest</p>
          </div>
        ) : undefined
      }
    >
      {loading ? (
        <Skeleton className="h-[240px] w-full rounded-xl" />
      ) : rows.length === 0 ? (
        <ChartEmpty
          icon={TrendingUp}
          title="No recovery data yet"
          hint="As patients report progress, their average recovery trend will be charted here."
          className="min-h-[240px]"
        />
      ) : (
        <ChartContainer config={recoveryConfig} className="aspect-auto h-[240px] w-full">
          <AreaChart data={rows} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="recoveryFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={BRAND.blue} stopOpacity={0.22} />
                <stop offset="100%" stopColor={BRAND.blue} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={CHART_GRID_STROKE} strokeDasharray="3 3" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tick={CHART_AXIS_TICK} />
            <YAxis tickLine={false} axisLine={false} domain={[0, 100]} tick={CHART_AXIS_TICK} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="recovery"
              stroke={BRAND.blue}
              strokeWidth={2.25}
              fill="url(#recoveryFill)"
              dot={{ r: 3, fill: "#fff", stroke: BRAND.blue, strokeWidth: 2 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ChartContainer>
      )}
    </Panel>
  )
}
