"use client"

import type { LucideIcon } from "lucide-react"
import { Check, Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { StatusPill, toneForStatus, IconTile } from "@/components/dashboard/kit"
import { Input } from "@/components/ui/input"
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  FormControl, FormDescription, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form"
import { toUtcDateKey } from "@/lib/condition-window"

// Condition status (Stable/Critical/Recovered) is hidden for now in the patient
// list and profile. Flip this to true to restore the badge everywhere it's used.
export const SHOW_CONDITION_STATUS = false

const STATUS_LABEL: Record<string, string> = {
  STABLE: "Stable",
  CRITICAL: "Critical",
  RECOVERED: "Recovered",
}

export function StatusBadge({ status }: { status: string }) {
  if (!SHOW_CONDITION_STATUS) return null
  const key = STATUS_LABEL[status] ? status : "STABLE"
  return <StatusPill tone={toneForStatus(key)}>{STATUS_LABEL[key]}</StatusPill>
}

export function conditionName(c: any): string {
  return c?.disease?.name || `Disease #${c?.diseaseId}`
}

export function ageFromDob(dob?: string | null): number | null {
  if (!dob) return null
  return Math.floor((new Date().getTime() - new Date(dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
}

export function titleCase(s?: string | null): string {
  if (!s) return "—"
  return s.charAt(0) + s.slice(1).toLowerCase()
}

/** Small uppercase label used above groups of content. */
export function Eyebrow({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <p className={cn("text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground", className)}>
      {children}
    </p>
  )
}

/** Header row for a profile tab section. */
export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/** Dialog header with a leading icon tile — keeps every patient dialog consistent. */
export function DialogIconHeader({
  icon,
  title,
  description,
  tone = "info",
}: {
  icon: LucideIcon
  title: React.ReactNode
  description?: React.ReactNode
  tone?: "neutral" | "info" | "success" | "warning" | "danger"
}) {
  return (
    <DialogHeader className="flex-row items-start gap-3 space-y-0 text-left">
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0 space-y-1">
        <DialogTitle className="font-display text-lg tracking-[-0.02em]">{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </div>
    </DialogHeader>
  )
}

/** Cost / info callout used in the enrollment and extension dialogs. */
export function Callout({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "neutral" | "danger"
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-3 text-sm",
        tone === "danger"
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-border bg-brand-mist text-muted-foreground",
        className
      )}
    >
      {children}
    </div>
  )
}

export function DatePickerField({
  field,
  label,
  required = false,
  minDate,
  maxDate,
  description,
}: {
  field: any
  label: string
  required?: boolean
  minDate?: string | Date | null
  maxDate?: string | Date | null
  description?: string
}) {
  // Native date inputs represent calendar days, so keep their value in the same
  // UTC date-key format used by backend billing and validation.
  const dateValue = toUtcDateKey(field.value) ?? ""

  return (
    <FormItem className="flex flex-col">
      <FormLabel>
        {label}{required && <span className="text-destructive"> *</span>}
      </FormLabel>
      <FormControl>
        <Input
          type="date"
          required={required}
          aria-required={required}
          min={toUtcDateKey(minDate) ?? undefined}
          max={toUtcDateKey(maxDate) ?? undefined}
          value={dateValue}
          onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
          className={cn("w-full", !field.value && "text-muted-foreground")}
        />
      </FormControl>
      {description && <FormDescription>{description}</FormDescription>}
      <FormMessage />
    </FormItem>
  )
}

/** Autocomplete results dropdown used under the disease / doctor / medicine search inputs. */
export function SuggestionList<T extends { id: number | string }>({
  loading,
  items,
  emptyText,
  selectedValue,
  renderLabel,
  onSelect,
}: {
  loading: boolean
  items: T[] | undefined
  emptyText: string
  selectedValue?: string
  renderLabel: (item: T) => React.ReactNode
  onSelect: (item: T) => void
}) {
  return (
    <div className="absolute top-[calc(100%+4px)] z-50 w-full overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-[0_12px_32px_-12px_rgba(10,22,48,0.25)] outline-none">
      {loading ? (
        <div className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Searching...
        </div>
      ) : items?.length === 0 ? (
        <div className="p-4 text-center text-sm text-muted-foreground">{emptyText}</div>
      ) : (
        <ul className="max-h-60 overflow-auto p-1 text-sm">
          {(items || []).map((item) => (
            <li
              key={item.id}
              className="relative flex w-full cursor-pointer select-none items-center rounded-lg py-2 pl-2.5 pr-8 outline-none hover:bg-brand-mist"
              onClick={() => onSelect(item)}
            >
              {renderLabel(item)}
              {selectedValue === String(item.id) && <Check className="absolute right-2 h-4 w-4 text-brand-blue" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
