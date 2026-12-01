"use client"

/**
 * Alivepost dashboard kit — the shared building blocks every dashboard page uses.
 * Keep pages consistent by composing these instead of hand-rolling cards/headers.
 *
 * Palette (also available as Tailwind classes: bg-brand-navy, text-brand-blue, …)
 *   navy  #0A1630  primary text, primary buttons
 *   blue  #0496FD  accents, links, focus, chart series 1
 *   green #7CC242  positive / recovered, chart series 2
 *   amber #F5A524  warning / high risk
 *   red   #E5484D  critical / destructive
 */

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

/* ─────────────────────────── Colours ─────────────────────────── */

export const BRAND = {
  navy: "#0A1630",
  deep: "#0B2E6B",
  blue: "#0496FD",
  teal: "#3FB6C9",
  green: "#7CC242",
  greenInk: "#4E8F1C",
  amber: "#F5A524",
  red: "#E5484D",
  slate: "#94A3B8",
} as const

/** Ordered categorical series for charts. */
export const CHART_SERIES = [BRAND.blue, BRAND.green, BRAND.deep, BRAND.amber, BRAND.teal, BRAND.red] as const

/** Semantic colours for clinical status in charts/legends. */
export const STATUS_COLORS = {
  stable: BRAND.green,
  recovered: BRAND.blue,
  critical: BRAND.red,
  warning: BRAND.amber,
  neutral: BRAND.slate,
} as const

/** Recharts styling helpers — pass to CartesianGrid / axes. */
export const CHART_GRID_STROKE = "#E4E8EF"
export const CHART_AXIS_TICK = { fontSize: 11, fill: "#5B6577" }

/* ─────────────────────────── Layout ─────────────────────────── */

/** Page body wrapper: consistent padding + max width. */
export function PageContainer({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-6 px-4 py-6 md:px-8 md:py-8", className)}>
      {children}
    </div>
  )
}

/** Title row at the top of every page. */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  eyebrow?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-brand-blue">{eyebrow}</p>
        )}
        <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-foreground md:text-[28px]">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/* ─────────────────────────── Surfaces ─────────────────────────── */

/** The standard card surface. Use instead of <Card> for new layouts. */
export function Panel({
  title,
  description,
  icon: Icon,
  action,
  className,
  bodyClassName,
  children,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  icon?: LucideIcon
  action?: React.ReactNode
  className?: string
  bodyClassName?: string
  children?: React.ReactNode
}) {
  const hasHeader = title || description || action
  return (
    <section
      className={cn(
        "flex flex-col rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(10,22,48,0.04)]",
        className
      )}
    >
      {hasHeader && (
        <header className="flex items-start justify-between gap-4 px-5 pt-5 md:px-6 md:pt-6">
          <div className="flex min-w-0 items-start gap-3">
            {Icon && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-mist text-brand-blue ring-1 ring-border">
                <Icon className="h-[18px] w-[18px]" />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="text-[15px] font-semibold leading-tight text-foreground">{title}</h2>}
              {description && <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={cn("flex-1 p-5 md:p-6", hasHeader && "pt-4 md:pt-5", bodyClassName)}>{children}</div>
    </section>
  )
}

/* ─────────────────────────── Stats ─────────────────────────── */

type Tone = "neutral" | "info" | "success" | "warning" | "danger"

const toneIcon: Record<Tone, string> = {
  neutral: "bg-secondary text-brand-navy",
  info: "bg-brand-blue/10 text-brand-blue",
  success: "bg-brand-green/15 text-brand-green-ink",
  warning: "bg-amber-100 text-amber-700",
  danger: "bg-red-50 text-red-600",
}

const toneValue: Record<Tone, string> = {
  neutral: "text-foreground",
  info: "text-foreground",
  success: "text-foreground",
  warning: "text-amber-700",
  danger: "text-red-600",
}

/** KPI tile. Pass `href` to make it a link. `emphasize` tints the tile when the value needs attention. */
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "neutral",
  emphasize = false,
  href,
  loading = false,
  className,
}: {
  label: string
  value: React.ReactNode
  icon?: LucideIcon
  hint?: React.ReactNode
  tone?: Tone
  emphasize?: boolean
  href?: string
  loading?: boolean
  className?: string
}) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        {Icon && (
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", toneIcon[tone])}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-9 w-20" />
      ) : (
        <p
          className={cn(
            "font-display mt-3 text-[32px] font-semibold leading-none tracking-[-0.04em] tabular-nums",
            emphasize ? toneValue[tone] : "text-foreground"
          )}
        >
          {value}
        </p>
      )}
      {hint && <p className={cn("mt-2 text-[13px] text-muted-foreground", href && "pr-6")}>{hint}</p>}
      {href && (
        <ArrowUpRight className="absolute bottom-5 right-5 h-4 w-4 text-muted-foreground/40 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-navy" />
      )}
    </>
  )

  const classes = cn(
    "group relative flex flex-col rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgba(10,22,48,0.04)] transition-all duration-200",
    emphasize && tone === "danger" && "border-red-200 bg-red-50/40",
    emphasize && tone === "warning" && "border-amber-200 bg-amber-50/40",
    !emphasize && "border-border",
    href && "hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(10,22,48,0.25)]",
    className
  )

  if (href) {
    return (
      <Link href={href} className={classes}>
        {body}
      </Link>
    )
  }
  return <div className={classes}>{body}</div>
}

/* ─────────────────────────── Status ─────────────────────────── */

const pillTone: Record<Tone, string> = {
  neutral: "bg-secondary text-slate-600 ring-slate-200",
  info: "bg-blue-50 text-blue-700 ring-blue-200",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  warning: "bg-amber-50 text-amber-700 ring-amber-200",
  danger: "bg-red-50 text-red-700 ring-red-200",
}

const dotTone: Record<Tone, string> = {
  neutral: "bg-slate-400",
  info: "bg-blue-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
}

/** Small rounded status label, e.g. <StatusPill tone="danger">Critical</StatusPill>. */
export function StatusPill({
  tone = "neutral",
  dot = true,
  className,
  children,
}: {
  tone?: Tone
  dot?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        pillTone[tone],
        className
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotTone[tone])} />}
      {children}
    </span>
  )
}

/** Map free-form clinical status strings to a tone. */
export function toneForStatus(status?: string | null): Tone {
  const s = (status || "").toLowerCase()
  if (/(critical|severe|emergency|missed|failed|overdue|high)/.test(s)) return "danger"
  if (/(warning|moderate|pending|review|medium|at.?risk)/.test(s)) return "warning"
  if (/(recovered|completed|taken|resolved|success|paid)/.test(s)) return "info"
  if (/(stable|active|ok|good|low|normal)/.test(s)) return "success"
  return "neutral"
}

/* ─────────────────────────── Empty / loading ─────────────────────────── */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-brand-mist/60 px-6 py-12 text-center",
        className
      )}
    >
      {Icon && (
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand-blue shadow-sm ring-1 ring-border">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="mt-4 text-[15px] font-semibold text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Stack of skeleton rows for list/table loading states. */
export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full rounded-xl" />
      ))}
    </div>
  )
}

/* ─────────────────────────── Misc ─────────────────────────── */

/** Rounded square icon tile. */
export function IconTile({ icon: Icon, tone = "info", className }: { icon: LucideIcon; tone?: Tone; className?: string }) {
  return (
    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", toneIcon[tone], className)}>
      <Icon className="h-5 w-5" />
    </span>
  )
}

/** Initials avatar with brand gradient. */
export function InitialsAvatar({ name, className }: { name?: string | null; className?: string }) {
  const initials =
    (name || "?")
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  return (
    <span
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-brand-green text-xs font-semibold text-white",
        className
      )}
    >
      {initials}
    </span>
  )
}

/** Wrapper for data tables: rounded border, horizontal scroll, consistent header styling. */
export function TableShell({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-card",
        "[&_thead_th]:h-11 [&_thead_th]:bg-brand-mist [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-muted-foreground",
        "[&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-brand-mist/70",
        className
      )}
    >
      <div className="overflow-x-auto">{children}</div>
    </div>
  )
}
