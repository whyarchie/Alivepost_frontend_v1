"use client"

import { AlertCircle, ChevronRight, Droplets, Users } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { DataPagination } from "@/components/data-pagination"
import { EmptyState, InitialsAvatar, SkeletonRows, StatusPill, TableShell } from "@/components/dashboard/kit"
import { StatusBadge, ageFromDob, conditionName, titleCase } from "./shared"

interface Pagination {
  total: number
  totalPages: number
}

function ConditionPills({ conditions }: { conditions?: any[] }) {
  const primary = conditions?.[0]
  if (!primary) return <span className="text-xs text-muted-foreground">No active conditions</span>
  const extra = (conditions?.length || 0) - 1
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <StatusPill tone="info" dot={false} className="max-w-[180px] truncate">
        {conditionName(primary)}
      </StatusPill>
      {extra > 0 && (
        <StatusPill tone="neutral" dot={false}>+{extra}</StatusPill>
      )}
      <StatusBadge status={primary.status} />
    </div>
  )
}

function BloodGroup({ value }: { value?: string | null }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
      <Droplets className="h-3 w-3" /> {value || "—"}
    </span>
  )
}

export function PatientDirectory({
  isLoading,
  isError,
  error,
  patients,
  pagination,
  page,
  limit,
  onPageChange,
  onLimitChange,
  onOpen,
}: {
  isLoading: boolean
  isError: boolean
  error: unknown
  patients: any[] | undefined
  pagination?: Pagination
  page: number
  limit: number
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  onOpen: (mobileNumber: string) => void
}) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5">
        <SkeletonRows rows={6} />
      </div>
    )
  }

  if (isError) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Failed to load patients list"
        description={(error as Error)?.message}
        className="border-red-200 bg-red-50/40"
      />
    )
  }

  if (!patients || patients.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No patients found"
        description="Add a new patient to get started."
      />
    )
  }

  const total = pagination?.total ?? patients.length
  const totalPages = pagination?.totalPages || 1
  const from = (page - 1) * limit + 1
  const to = Math.min(from + patients.length - 1, total)

  return (
    <TableShell>
      {/* Desktop table */}
      <Table className="hidden md:table">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-5">Patient</TableHead>
            <TableHead>Gender &amp; age</TableHead>
            <TableHead>ID document</TableHead>
            <TableHead>Mobile</TableHead>
            <TableHead>Condition(s)</TableHead>
            <TableHead className="pr-5 text-right">
              <span className="sr-only">Action</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {patients.map((pat: any) => {
            const age = ageFromDob(pat.dateOfBirth)
            return (
              <TableRow
                key={pat.id}
                className="group cursor-pointer"
                onClick={() => onOpen(pat.mobileNumber)}
              >
                <TableCell className="py-3 pl-5">
                  <div className="flex items-center gap-3">
                    <InitialsAvatar name={pat.name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold leading-tight text-foreground">{pat.name}</p>
                      <div className="mt-1"><BloodGroup value={pat.bloodGroup} /></div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <p className="text-sm text-foreground">{titleCase(pat.gender)}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{age ?? "—"} years old</p>
                </TableCell>
                <TableCell>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{pat.idType || "—"}</p>
                  <p className="mt-0.5 text-sm tabular-nums text-foreground">{pat.idNumber || "—"}</p>
                </TableCell>
                <TableCell className="text-sm tabular-nums text-foreground">
                  {pat.mobileNumber || "—"}
                </TableCell>
                <TableCell>
                  <ConditionPills conditions={pat.conditions} />
                </TableCell>
                <TableCell className="pr-5 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => { e.stopPropagation(); onOpen(pat.mobileNumber) }}
                    className="h-8 gap-1 rounded-lg text-xs font-medium group-hover:border-brand-navy/30"
                  >
                    View profile <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      {/* Mobile list */}
      <ul className="divide-y divide-border md:hidden">
        {patients.map((pat: any) => {
          const age = ageFromDob(pat.dateOfBirth)
          return (
            <li key={pat.id}>
              <button
                type="button"
                onClick={() => onOpen(pat.mobileNumber)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-brand-mist/70"
              >
                <InitialsAvatar name={pat.name} className="h-10 w-10" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">{pat.name}</p>
                    <BloodGroup value={pat.bloodGroup} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
                    {pat.mobileNumber || "—"} · {titleCase(pat.gender)}, {age ?? "—"}y
                  </p>
                  <div className="mt-2"><ConditionPills conditions={pat.conditions} /></div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          )
        })}
      </ul>

      {/* Footer / pagination */}
      {pagination && pagination.total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-card px-4 py-3 sm:flex-row md:px-5">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>Rows</span>
              <Select
                value={String(limit)}
                onValueChange={(value) => onLimitChange(Number(value))}
              >
                <SelectTrigger className="h-8 w-[72px] rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 5, 10, 20, 50].map((size) => (
                    <SelectItem key={size} value={String(size)}>{size}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <span className="tabular-nums">
              <span className="font-medium text-foreground">{from}–{to}</span> of{" "}
              <span className="font-medium text-foreground">{total}</span> patients
            </span>
          </div>
          <div className="sm:ml-auto [&_nav]:mx-0 [&_nav]:w-auto">
            {totalPages > 1 ? (
              <DataPagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
            ) : (
              <span className="text-xs text-muted-foreground">Page 1 of 1</span>
            )}
          </div>
        </div>
      )}
    </TableShell>
  )
}
