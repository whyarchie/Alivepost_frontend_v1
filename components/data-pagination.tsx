"use client"

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react"
import { cn } from "@/lib/utils"

// Build the list of page tokens to render: actual page numbers plus
// "ellipsis" markers when there are too many pages to show them all.
function pageTokens(current: number, total: number): (number | "ellipsis")[] {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1)
    }
    const tokens: (number | "ellipsis")[] = [1]
    const start = Math.max(2, current - 1)
    const end = Math.min(total - 1, current + 1)
    if (start > 2) tokens.push("ellipsis")
    for (let p = start; p <= end; p++) tokens.push(p)
    if (end < total - 1) tokens.push("ellipsis")
    tokens.push(total)
    return tokens
}

const itemBase =
    "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"

export function DataPagination({
    page,
    totalPages,
    onPageChange,
}: {
    page: number
    totalPages: number
    onPageChange: (page: number) => void
}) {
    if (totalPages <= 1) return null

    const prevDisabled = page <= 1
    const nextDisabled = page >= totalPages

    return (
        <nav role="navigation" aria-label="pagination" className="flex w-full justify-center">
            <ul className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-[0_1px_2px_rgba(10,22,48,0.04)]">
                <li>
                    <button
                        type="button"
                        aria-label="Go to previous page"
                        disabled={prevDisabled}
                        onClick={() => { if (page > 1) onPageChange(page - 1) }}
                        className={cn(
                            itemBase,
                            "gap-1 text-muted-foreground hover:bg-brand-mist hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                        )}
                    >
                        <ChevronLeft className="h-4 w-4" />
                        <span className="hidden pr-1 sm:inline">Prev</span>
                    </button>
                </li>
                {pageTokens(page, totalPages).map((token, i) =>
                    token === "ellipsis" ? (
                        <li key={`e-${i}`} aria-hidden className="flex h-8 w-6 items-center justify-center text-muted-foreground/70">
                            <MoreHorizontal className="h-4 w-4" />
                        </li>
                    ) : (
                        <li key={token}>
                            <button
                                type="button"
                                aria-label={`Page ${token}`}
                                aria-current={token === page ? "page" : undefined}
                                onClick={() => onPageChange(token)}
                                className={cn(
                                    itemBase,
                                    token === page
                                        ? "bg-brand-navy text-white shadow-sm"
                                        : "text-muted-foreground hover:bg-brand-mist hover:text-foreground"
                                )}
                            >
                                {token}
                            </button>
                        </li>
                    )
                )}
                <li>
                    <button
                        type="button"
                        aria-label="Go to next page"
                        disabled={nextDisabled}
                        onClick={() => { if (page < totalPages) onPageChange(page + 1) }}
                        className={cn(
                            itemBase,
                            "gap-1 text-muted-foreground hover:bg-brand-mist hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                        )}
                    >
                        <span className="hidden pl-1 sm:inline">Next</span>
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </li>
            </ul>
        </nav>
    )
}
