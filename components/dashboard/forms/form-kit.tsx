"use client"

/**
 * Shared building blocks for the large dashboard forms (enroll patient,
 * progress builder). Complements components/dashboard/kit.tsx.
 */

import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/** Consistent control sizing for inputs / select triggers inside big forms. */
export const fieldInput =
  "h-11 rounded-xl border-border bg-white text-[15px] shadow-none placeholder:text-slate-400 md:text-[15px]"
export const fieldSelect =
  "h-11 w-full rounded-xl border-border bg-white text-[15px] shadow-none data-[size=default]:h-11"
/** Validation message styling (pass to <FormMessage className=…>). */
export const fieldMessage = "flex items-center gap-1.5 text-[13px] font-medium text-red-600"

/** Input with a leading icon. Children should be a single <Input>; give it `pl-10`. */
export function IconField({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      {children}
    </div>
  )
}

/** Small numbered/iconed badge used to mark the steps of a form. */
export function StepBadge({ n, done = false }: { n: number; done?: boolean }) {
  return (
    <span
      className={cn(
        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
        done ? "bg-brand-green/15 text-brand-green-ink" : "bg-brand-navy text-white"
      )}
    >
      {n}
    </span>
  )
}

/** Label/value row for summary side panels. */
export function SummaryRow({
  label,
  value,
  muted = false,
}: {
  label: React.ReactNode
  value: React.ReactNode
  muted?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className={cn("min-w-0 text-right font-medium", muted ? "text-slate-400" : "text-foreground")}>{value}</dd>
    </div>
  )
}

/** Checklist item for "ready to submit" summaries. */
export function CheckItem({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <span
        className={cn(
          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ring-1 ring-inset",
          ok ? "bg-brand-green text-white ring-brand-green" : "bg-white text-transparent ring-slate-300"
        )}
      >
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M2.5 6.2 5 8.5l4.5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className={ok ? "text-foreground" : "text-muted-foreground"}>{children}</span>
    </li>
  )
}

/**
 * Sticky action bar pinned to the bottom of the viewport while the form is on
 * screen. `hint` sits left (hidden on small screens), actions sit right.
 */
export function FormActionBar({
  hint,
  children,
  className,
}: {
  hint?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("sticky bottom-0 z-20 -mx-4 mt-2 md:-mx-8", className)}>
      <div className="border-t border-border bg-white/90 px-4 py-3 backdrop-blur-md supports-[backdrop-filter]:bg-white/75 pr-20 md:pl-8 md:pr-24">
        <div className="flex items-center justify-between gap-3">
          <div className="hidden min-w-0 text-[13px] text-muted-foreground sm:block">{hint}</div>
          <div className="flex w-full items-center gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{children}</div>
        </div>
      </div>
    </div>
  )
}
