"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MessageSquare,
  Phone,
  SearchX,
  Stethoscope,
  UserRoundPlus,
  X,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"

import {
  getAllDoctors,
  listHospitalBookings,
  updateHospitalBookingStatus,
  type BookingStatus,
  type HospitalBookingItem,
} from "@/lib/api"
import { useDebounce } from "@/hooks/use-debounce"
import { buildTelUrl } from "@/lib/utils"
import { formatTimeSlotLabel } from "@/components/hospital/book-appointment-form"
import {
  PageContainer,
  PageHeader,
  StatCard,
  StatusPill,
} from "@/components/dashboard/kit"
import {
  CatalogResults,
  CatalogToolbar,
  CountBadge,
} from "@/components/dashboard/catalog/catalog-page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const PAGE_SIZE = 15

const STATUS_TABS: Array<{ value: BookingStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
]

function statusTone(status: BookingStatus) {
  switch (status) {
    case "PENDING":
      return "warning" as const
    case "CONFIRMED":
      return "info" as const
    case "COMPLETED":
      return "success" as const
    case "CANCELLED":
      return "neutral" as const
  }
}

function statusLabel(status: BookingStatus) {
  switch (status) {
    case "PENDING":
      return "Pending"
    case "CONFIRMED":
      return "Confirmed"
    case "COMPLETED":
      return "Completed"
    case "CANCELLED":
      return "Cancelled"
  }
}

function formatPreferredDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}

export default function HospitalBookingsPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "ALL">("ALL")
  const [doctorFilter, setDoctorFilter] = useState<string>("ALL")
  const [dateFilter, setDateFilter] = useState<string>("")
  const [searchValue, setSearchValue] = useState("")
  const [page, setPage] = useState(1)
  const [profileSlug, setProfileSlug] = useState<string | null>(null)

  const [noteTarget, setNoteTarget] = useState<HospitalBookingItem | null>(null)
  const [noteStatus, setNoteStatus] = useState<BookingStatus>("CONFIRMED")
  const [noteText, setNoteText] = useState("")

  const debouncedSearch = useDebounce(searchValue.trim(), 300)

  useEffect(() => {
    try {
      const raw = localStorage.getItem("hospitalInfo")
      if (raw) {
        const parsed = JSON.parse(raw)
        setProfileSlug(
          parsed?.userId || (parsed?.id ? String(parsed.id) : null),
        )
      }
    } catch {}
  }, [])

  useEffect(() => {
    setPage(1)
  }, [statusFilter, doctorFilter, dateFilter, debouncedSearch])

  const doctorsQuery = useQuery({
    queryKey: ["doctors-all"],
    queryFn: getAllDoctors,
  })

  const bookingsQuery = useQuery({
    queryKey: [
      "hospital-bookings",
      statusFilter,
      doctorFilter,
      dateFilter,
      debouncedSearch,
      page,
    ],
    queryFn: () =>
      listHospitalBookings({
        status: statusFilter,
        ...(doctorFilter !== "ALL" ? { doctorId: Number(doctorFilter) } : {}),
        ...(dateFilter ? { date: dateFilter } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        page,
        limit: PAGE_SIZE,
      }),
  })

  const updateMutation = useMutation({
    mutationFn: ({
      bookingId,
      status,
      hospitalNotes,
    }: {
      bookingId: number
      status: BookingStatus
      hospitalNotes?: string | null
    }) => updateHospitalBookingStatus(bookingId, { status, hospitalNotes }),
    onSuccess: (res) => {
      toast.success(`Booking marked ${statusLabel(res.data.status).toLowerCase()}`)
      queryClient.invalidateQueries({ queryKey: ["hospital-bookings"] })
      setNoteTarget(null)
    },
    onError: (err: Error) => {
      toast.error("Failed to update booking", { description: err.message })
    },
  })

  const bookings = bookingsQuery.data?.data?.bookings ?? []
  const counts = bookingsQuery.data?.data?.counts ?? {
    all: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  }
  const pagination = bookingsQuery.data?.data?.pagination ?? {
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  }
  const doctors = doctorsQuery.data?.data ?? []

  function openNoteModal(booking: HospitalBookingItem, nextStatus: BookingStatus) {
    setNoteTarget(booking)
    setNoteStatus(nextStatus)
    setNoteText(booking.hospitalNotes ?? "")
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Patient care"
        title={
          <>
            Bookings
            <CountBadge count={counts.all} loading={bookingsQuery.isLoading} />
          </>
        }
        description="Manage appointment requests submitted by patients from your public hospital and doctor pages."
        actions={
          profileSlug ? (
            <Button variant="outline" className="rounded-xl bg-white" asChild>
              <Link
                href={`/hospital/${encodeURIComponent(profileSlug)}`}
                target="_blank"
              >
                <ExternalLink className="mr-1.5 h-4 w-4" />
                Open booking page
              </Link>
            </Button>
          ) : undefined
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">
        <StatCard
          label="Pending review"
          value={counts.pending}
          icon={Clock}
          tone="warning"
          emphasize={counts.pending > 0}
          loading={bookingsQuery.isLoading}
          hint="Awaiting hospital confirmation"
        />
        <StatCard
          label="Confirmed"
          value={counts.confirmed}
          icon={CalendarCheck}
          tone="info"
          loading={bookingsQuery.isLoading}
          hint="Scheduled patient visits"
        />
        <StatCard
          label="Completed"
          value={counts.completed}
          icon={CheckCircle2}
          tone="success"
          loading={bookingsQuery.isLoading}
          hint="Visits completed"
        />
        <StatCard
          label="Total requests"
          value={counts.all}
          icon={Calendar}
          tone="neutral"
          loading={bookingsQuery.isLoading}
          hint={`${counts.cancelled} cancelled`}
        />
      </div>

      {/* Status tabs & filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-white p-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value
            const countVal =
              tab.value === "ALL"
                ? counts.all
                : tab.value === "PENDING"
                  ? counts.pending
                  : tab.value === "CONFIRMED"
                    ? counts.confirmed
                    : tab.value === "COMPLETED"
                      ? counts.completed
                      : counts.cancelled
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-brand-navy text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {countVal}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-48">
            <Select value={doctorFilter} onValueChange={setDoctorFilter}>
              <SelectTrigger className="h-9 rounded-xl bg-white text-xs">
                <SelectValue placeholder="All doctors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All doctors</SelectItem>
                {doctors.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="relative flex items-center">
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-9 w-40 rounded-xl bg-white text-xs"
              aria-label="Filter by preferred date"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="ml-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                title="Clear date filter"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <CatalogToolbar
        value={searchValue}
        onChange={setSearchValue}
        placeholder="Search by patient name, mobile number, booking code, or doctor..."
        resultLabel={
          debouncedSearch && !bookingsQuery.isLoading
            ? `${pagination.total} ${pagination.total === 1 ? "result" : "results"} for “${debouncedSearch}”`
            : undefined
        }
      />

      <CatalogResults
        loading={bookingsQuery.isLoading}
        isEmpty={bookings.length === 0}
        empty={
          debouncedSearch || statusFilter !== "ALL" || doctorFilter !== "ALL" || dateFilter
            ? {
                icon: SearchX,
                title: "No matching bookings",
                description:
                  "Try clearing your search or changing the status/date filter.",
              }
            : {
                icon: CalendarCheck,
                title: "No bookings yet",
                description:
                  "When patients click Book Appointment on your public hospital or doctor profile, requests will appear here.",
              }
        }
        page={pagination.page}
        totalPages={pagination.totalPages}
        pageSize={PAGE_SIZE}
        total={pagination.total}
        noun={pagination.total === 1 ? "booking" : "bookings"}
        onPageChange={setPage}
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Reference &amp; Patient</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead>Preferred Schedule</TableHead>
              <TableHead className="hidden lg:table-cell">Reason / Notes</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.map((b) => (
              <TableRow key={b.id}>
                <TableCell>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-brand-blue">
                        {b.bookingCode}
                      </span>
                      {b.patient && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                          Enrolled
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-foreground">{b.patientName}</p>
                    <a
                      href={buildTelUrl(b.mobileNumber)}
                      className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-brand-blue hover:underline"
                    >
                      <Phone className="h-3 w-3" />
                      {b.mobileNumber}
                    </a>
                  </div>
                </TableCell>

                <TableCell>
                  {b.doctor ? (
                    <div className="space-y-0.5">
                      <p className="flex items-center gap-1 text-sm font-medium text-foreground">
                        <Stethoscope className="h-3.5 w-3.5 text-brand-blue" />
                        {b.doctor.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {b.doctor.specialization.name}
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">
                      Any available doctor
                    </span>
                  )}
                </TableCell>

                <TableCell>
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-foreground">
                      {formatPreferredDate(b.preferredDate)}
                    </p>
                    <p className="text-muted-foreground">
                      {formatTimeSlotLabel(b.timeSlot)}
                    </p>
                  </div>
                </TableCell>

                <TableCell className="hidden max-w-xs whitespace-normal lg:table-cell">
                  <div className="space-y-1 text-xs">
                    {b.reason ? (
                      <p className="line-clamp-2 text-slate-700">{b.reason}</p>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                    {b.hospitalNotes && (
                      <p className="line-clamp-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                        Note: {b.hospitalNotes}
                      </p>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  <StatusPill tone={statusTone(b.status)}>
                    {statusLabel(b.status)}
                  </StatusPill>
                </TableCell>

                <TableCell className="text-right">
                  <div className="inline-flex flex-wrap items-center justify-end gap-1">
                    {b.status === "PENDING" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-lg bg-white px-2.5 text-xs text-blue-700 hover:bg-blue-50"
                        disabled={updateMutation.isPending}
                        onClick={() => openNoteModal(b, "CONFIRMED")}
                      >
                        <Check className="mr-1 h-3.5 w-3.5" />
                        Confirm
                      </Button>
                    )}
                    {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-lg bg-white px-2.5 text-xs text-emerald-700 hover:bg-emerald-50"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            bookingId: b.id,
                            status: "COMPLETED",
                          })
                        }
                      >
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        Complete
                      </Button>
                    )}
                    {b.status !== "CANCELLED" && b.status !== "COMPLETED" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-lg px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                        disabled={updateMutation.isPending}
                        onClick={() => openNoteModal(b, "CANCELLED")}
                        title="Cancel booking"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-lg px-2 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => openNoteModal(b, b.status)}
                      title="Update note / status"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                    </Button>
                    {!b.patient && (
                      <Button
                        asChild
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-lg px-2 text-xs text-brand-blue hover:bg-blue-50"
                        title="Enroll patient in AlivePost"
                      >
                        <Link
                          href={`/dashboard/create-patient?name=${encodeURIComponent(b.patientName)}&mobile=${encodeURIComponent(b.mobileNumber)}`}
                        >
                          <UserRoundPlus className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CatalogResults>

      {/* Update Status & Hospital Note Dialog */}
      <Dialog
        open={Boolean(noteTarget)}
        onOpenChange={(open) => {
          if (!open) setNoteTarget(null)
        }}
      >
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-semibold">
              Update Booking {noteTarget?.bookingCode}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {noteTarget?.patientName} ({noteTarget?.mobileNumber}) ·{" "}
              {noteTarget
                ? formatPreferredDate(noteTarget.preferredDate)
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={noteStatus}
                onValueChange={(v) => setNoteStatus(v as BookingStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hospital-booking-note">
                Hospital Note (internal)
              </Label>
              <Textarea
                id="hospital-booking-note"
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="e.g. Confirmed for 10:30 AM with Dr. Sharma, token #4..."
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setNoteTarget(null)}
                disabled={updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={updateMutation.isPending || !noteTarget}
                onClick={() => {
                  if (!noteTarget) return
                  updateMutation.mutate({
                    bookingId: noteTarget.id,
                    status: noteStatus,
                    hospitalNotes: noteText.trim() || null,
                  })
                }}
              >
                {updateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
