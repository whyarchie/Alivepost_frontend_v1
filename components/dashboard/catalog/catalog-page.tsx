"use client"

/**
 * Shared building blocks for the catalog pages (Doctors / Medications / Diseases):
 * header count, search toolbar, results surface (loading / empty / table + footer
 * pagination) and a consistent "Add …" dialog shell.
 */

import type { LucideIcon } from "lucide-react"
import { Loader2, Plus, Search, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
    Dialog, DialogClose, DialogContent, DialogDescription,
    DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { DataPagination } from "@/components/data-pagination"
import { EmptyState, TableShell } from "@/components/dashboard/kit"

/* ─────────────────────────── Header count ─────────────────────────── */

/** Small count chip shown next to a page title. */
export function CountBadge({ count, loading }: { count?: number; loading?: boolean }) {
    if (loading) return <Skeleton className="ml-2.5 inline-block h-6 w-9 rounded-full align-middle" />
    if (count === undefined) return null
    return (
        <span className="ml-2.5 inline-flex h-6 items-center rounded-full bg-white px-2.5 align-middle font-sans text-[13px] font-medium tracking-normal tabular-nums text-muted-foreground ring-1 ring-border">
            {count}
        </span>
    )
}

/* ─────────────────────────── Toolbar ─────────────────────────── */

export function CatalogToolbar({
    value,
    onChange,
    placeholder,
    resultLabel,
}: {
    value: string
    onChange: (value: string) => void
    placeholder: string
    /** e.g. "3 results" — shown on the right while searching. */
    resultLabel?: React.ReactNode
}) {
    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    placeholder={placeholder}
                    className="h-10 rounded-xl bg-white pl-9 pr-9 shadow-[0_1px_2px_rgba(10,22,48,0.04)]"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                />
                {value && (
                    <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => onChange("")}
                        className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-brand-mist hover:text-foreground"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                )}
            </div>
            {resultLabel && <p className="text-[13px] text-muted-foreground">{resultLabel}</p>}
        </div>
    )
}

/* ─────────────────────────── Results surface ─────────────────────────── */

/** Skeleton table rows that match the catalog table rhythm. */
function CatalogSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="h-11 border-b border-border bg-brand-mist" />
            <div className="divide-y divide-border">
                {Array.from({ length: rows }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-4 py-3.5">
                        <Skeleton className="h-9 w-9 rounded-full" />
                        <div className="flex-1 space-y-2">
                            <Skeleton className="h-3.5 w-40" />
                            <Skeleton className="h-3 w-24" />
                        </div>
                        <Skeleton className="hidden h-5 w-20 rounded-full sm:block" />
                    </div>
                ))}
            </div>
        </div>
    )
}

export function CatalogResults({
    loading,
    isEmpty,
    empty,
    page,
    totalPages,
    pageSize,
    total,
    noun,
    onPageChange,
    children,
}: {
    loading: boolean
    isEmpty: boolean
    empty: { icon: LucideIcon; title: string; description?: React.ReactNode; action?: React.ReactNode }
    page: number
    totalPages: number
    pageSize: number
    total: number
    /** Plural noun for the footer, e.g. "doctors". */
    noun: string
    onPageChange: (page: number) => void
    /** The <Table>. */
    children: React.ReactNode
}) {
    if (loading) return <CatalogSkeleton />
    if (isEmpty) {
        return (
            <EmptyState
                icon={empty.icon}
                title={empty.title}
                description={empty.description}
                action={empty.action}
                className="bg-white py-16"
            />
        )
    }

    const from = (page - 1) * pageSize + 1
    const to = Math.min(page * pageSize, total)

    return (
        <TableShell className="shadow-[0_1px_2px_rgba(10,22,48,0.04)] [&_tbody_td]:py-3.5 [&_thead_th]:px-4 [&_tbody_td]:px-4">
            {children}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-white px-4 py-3 sm:flex-row">
                <p className="text-[13px] text-muted-foreground">
                    Showing <span className="font-medium tabular-nums text-foreground">{from}–{to}</span> of{" "}
                    <span className="font-medium tabular-nums text-foreground">{total}</span> {noun}
                </p>
                {totalPages > 1 && (
                    <div className="sm:[&_nav]:justify-end">
                        <DataPagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
                    </div>
                )}
            </div>
        </TableShell>
    )
}

/* ─────────────────────────── Add dialog ─────────────────────────── */

export function AddDialog({
    open,
    onOpenChange,
    triggerLabel,
    icon: Icon,
    title,
    description,
    className,
    children,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    triggerLabel: string
    icon: LucideIcon
    title: string
    description: React.ReactNode
    className?: string
    /** The <Form>/<form>; use <AddDialogBody> + <AddDialogFooter> inside it. */
    children: React.ReactNode
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button className="h-10 gap-1.5 rounded-xl px-4 shadow-sm">
                    <Plus className="h-4 w-4" /> {triggerLabel}
                </Button>
            </DialogTrigger>
            <DialogContent
                className={cn(
                    "gap-0 overflow-hidden rounded-2xl border-border p-0 shadow-[0_24px_64px_-24px_rgba(10,22,48,0.45)] sm:max-w-md",
                    className
                )}
            >
                <DialogHeader className="flex-row items-start gap-3.5 space-y-0 border-b border-border px-6 pb-5 pt-6 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/15">
                        <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 space-y-1 pr-6">
                        <DialogTitle className="font-display text-[17px] font-semibold tracking-[-0.01em]">{title}</DialogTitle>
                        <DialogDescription className="text-[13px] leading-relaxed">{description}</DialogDescription>
                    </div>
                </DialogHeader>
                {children}
            </DialogContent>
        </Dialog>
    )
}

export function AddDialogBody({ className, children }: { className?: string; children: React.ReactNode }) {
    return <div className={cn("space-y-4 px-6 py-5", className)}>{children}</div>
}

export function AddDialogFooter({
    pending,
    submitLabel,
}: {
    pending: boolean
    submitLabel: string
}) {
    return (
        <div className="flex flex-col-reverse gap-2 border-t border-border bg-brand-mist/60 px-6 py-4 sm:flex-row sm:justify-end">
            <DialogClose asChild>
                <Button type="button" variant="outline" className="rounded-xl bg-white" disabled={pending}>
                    Cancel
                </Button>
            </DialogClose>
            <Button type="submit" className="min-w-32 rounded-xl" disabled={pending}>
                {pending ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Adding...</>
                ) : submitLabel}
            </Button>
        </div>
    )
}

/** Required-field marker for form labels. */
export function Req() {
    return <span className="text-red-500">*</span>
}
