"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useMutation } from "@tanstack/react-query"
import {
  ArrowLeft,
  Building2,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react"
import { toast } from "sonner"

import {
  createPublicHospitalBooking,
  type BookingTimeSlot,
  type PublicBookingConfirmation,
} from "@/lib/api"
import { buildGoogleMapsUrl, buildTelUrl, cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export interface BookingHospitalOption {
  id: number
  userId?: string
  name: string
  address?: string
  helplineNumber?: string
}

export interface BookingDoctorOption {
  id: number
  name: string
  username?: string
  yoe?: number
  education?: string[]
  consultationFee?: number | null
  specialization?: {
    name: string
  } | null
}

const TIME_SLOT_OPTIONS: Array<{
  value: BookingTimeSlot
  label: string
  hint: string
}> = [
  { value: "MORNING", label: "Morning", hint: "9:00 AM – 12:00 PM" },
  { value: "AFTERNOON", label: "Afternoon", hint: "12:00 PM – 4:00 PM" },
  { value: "EVENING", label: "Evening", hint: "4:00 PM – 8:00 PM" },
]

function localTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function localMaxDateIso(): string {
  const max = new Date()
  max.setDate(max.getDate() + 90)
  const y = max.getFullYear()
  const m = String(max.getMonth() + 1).padStart(2, "0")
  const d = String(max.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function formatTimeSlotLabel(slot: string): string {
  const match = TIME_SLOT_OPTIONS.find((item) => item.value === slot)
  return match ? `${match.label} (${match.hint})` : slot
}

function SearchableDoctorPicker({
  doctors,
  value,
  onChange,
  disabled,
}: {
  doctors: BookingDoctorOption[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const selected = useMemo(
    () =>
      value !== "ANY"
        ? doctors.find((d) => String(d.id) === value) ?? null
        : null,
    [doctors, value],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return doctors
    return doctors.filter((d) => {
      const haystack = [
        d.name,
        d.username ?? "",
        d.specialization?.name ?? "",
        ...(d.education ?? []),
      ]
        .join(" ")
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [doctors, query])

  useEffect(() => {
    if (!open) {
      setQuery("")
      return
    }
    const t = setTimeout(() => searchInputRef.current?.focus(), 10)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    function onOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onOutside)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onOutside)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <button
          type="button"
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((prev) => !prev)}
          className={cn(
            "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-left text-sm shadow-xs transition-colors",
            "hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0496FD]",
            disabled && "cursor-not-allowed opacity-60",
            selected ? "pr-14" : "pr-9",
          )}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2.5 truncate">
            <Stethoscope className="h-4 w-4 shrink-0 text-[#0496FD]" />
            {selected ? (
              <span className="min-w-0 truncate">
                <span className="font-semibold text-[#0A1630]">
                  {selected.name}
                </span>
                {selected.specialization?.name && (
                  <span className="ml-1.5 text-xs text-slate-500">
                    · {selected.specialization.name}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-slate-600">
                Any available doctor (optional)
              </span>
            )}
          </span>
        </button>

        {selected && !disabled && (
          <button
            type="button"
            aria-label="Clear selected doctor"
            onClick={(e) => {
              e.stopPropagation()
              onChange("ANY")
              setOpen(false)
            }}
            className="absolute right-8 flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        <ChevronDown
          className={cn(
            "pointer-events-none absolute right-3 h-4 w-4 text-slate-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="border-b border-slate-100 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                ref={searchInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search doctor by name, @username, or specialty..."
                className="h-9 rounded-lg border-slate-200 pl-9 pr-8 text-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear doctor search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto p-1.5">
            <button
              type="button"
              onClick={() => {
                onChange("ANY")
                setOpen(false)
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition-colors hover:bg-[#F7F9FC]",
                value === "ANY" && "bg-[#EEF4FF] font-semibold text-[#0B2E6B]",
              )}
            >
              <div>
                <p className="text-sm font-medium text-[#0A1630]">
                  Any available doctor
                </p>
                <p className="text-[11px] text-slate-500">
                  Hospital will assign the right specialist for your concern
                </p>
              </div>
              {value === "ANY" && (
                <Check className="h-4 w-4 shrink-0 text-[#0496FD]" />
              )}
            </button>

            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-slate-500">
                No doctors match “{query}”
              </p>
            ) : (
              filtered.map((doc) => {
                const isSelected = String(doc.id) === value
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      onChange(String(doc.id))
                      setOpen(false)
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[#F7F9FC]",
                      isSelected && "bg-[#EEF4FF]",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0A1630]">
                        {doc.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {doc.specialization?.name ?? "Specialist"}
                        {doc.username ? ` · @${doc.username}` : ""}
                        {typeof doc.yoe === "number"
                          ? ` · ${doc.yoe} yrs exp`
                          : ""}
                      </p>
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-[#0496FD]" />
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function SearchableHospitalPicker({
  hospitals,
  value,
  onChange,
  disabled,
}: {
  hospitals: BookingHospitalOption[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const selected = useMemo(
    () => hospitals.find((h) => String(h.id) === value) ?? null,
    [hospitals, value],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return hospitals
    return hospitals.filter((h) =>
      `${h.name} ${h.address ?? ""}`.toLowerCase().includes(q),
    )
  }, [hospitals, query])

  useEffect(() => {
    if (!open) {
      setQuery("")
      return
    }
    const t = setTimeout(() => searchInputRef.current?.focus(), 10)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    function onOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onOutside)
    return () => document.removeEventListener("mousedown", onOutside)
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-left text-sm shadow-xs transition-colors",
          "hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0496FD]",
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5 truncate">
          <Building2 className="h-4 w-4 shrink-0 text-[#5FA329]" />
          {selected ? (
            <span className="truncate font-semibold text-[#0A1630]">
              {selected.name}
            </span>
          ) : (
            <span className="text-slate-500">Select a hospital...</span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                ref={searchInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hospital by name or address..."
                className="h-9 rounded-lg border-slate-200 pl-9 text-xs"
              />
            </div>
          </div>
          <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="px-3 py-5 text-center text-xs text-slate-500">
                No hospitals match “{query}”
              </p>
            ) : (
              filtered.map((h) => {
                const isSelected = String(h.id) === value
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      onChange(String(h.id))
                      setOpen(false)
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[#F7F9FC]",
                      isSelected && "bg-[#EEF4FF]",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0A1630]">
                        {h.name}
                      </p>
                      {h.address && (
                        <p className="truncate text-[11px] text-slate-500">
                          {h.address}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-[#0496FD]" />
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function BookAppointmentPageView({
  backHref,
  backLabel,
  heading,
  subheading,
  hospitals,
  doctors,
  initialHospitalId,
  initialDoctorId,
  lockedDoctor,
}: {
  backHref: string
  backLabel: string
  heading: string
  subheading: string
  hospitals: BookingHospitalOption[]
  doctors?: BookingDoctorOption[]
  initialHospitalId?: number | null
  initialDoctorId?: number | null
  lockedDoctor?: BookingDoctorOption | null
}) {
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(() => {
    const id =
      initialHospitalId ??
      (hospitals.length === 1 ? hospitals[0].id : undefined)
    return id ? String(id) : ""
  })
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(() => {
    if (lockedDoctor) return String(lockedDoctor.id)
    if (initialDoctorId) return String(initialDoctorId)
    return "ANY"
  })
  const [patientName, setPatientName] = useState("")
  const [mobileNumber, setMobileNumber] = useState("")
  const [preferredDate, setPreferredDate] = useState(localTodayIso)
  const [timeSlot, setTimeSlot] = useState<BookingTimeSlot>("MORNING")
  const [reason, setReason] = useState("")
  const [confirmation, setConfirmation] =
    useState<PublicBookingConfirmation | null>(null)

  useEffect(() => {
    if (initialHospitalId) {
      setSelectedHospitalId(String(initialHospitalId))
    } else if (hospitals.length === 1) {
      setSelectedHospitalId(String(hospitals[0].id))
    }
  }, [initialHospitalId, hospitals])

  useEffect(() => {
    if (lockedDoctor) {
      setSelectedDoctorId(String(lockedDoctor.id))
    } else if (initialDoctorId) {
      setSelectedDoctorId(String(initialDoctorId))
    }
  }, [lockedDoctor, initialDoctorId])

  const activeHospital =
    hospitals.find((h) => String(h.id) === selectedHospitalId) ??
    (hospitals.length === 1 ? hospitals[0] : undefined)

  const activeDoctor =
    lockedDoctor ??
    (selectedDoctorId !== "ANY"
      ? (doctors ?? []).find((d) => String(d.id) === selectedDoctorId) ?? null
      : null)

  const bookingMutation = useMutation({
    mutationFn: async () => {
      if (!activeHospital) {
        throw new Error("Please select a hospital")
      }
      const cleanName = patientName.trim()
      if (cleanName.length < 2) {
        throw new Error("Please enter your full name")
      }
      const cleanMobile = mobileNumber.replace(/\D/g, "")
      if (cleanMobile.length < 10 || cleanMobile.length > 15) {
        throw new Error("Enter a valid 10–15 digit mobile number")
      }
      if (!preferredDate) {
        throw new Error("Select a preferred appointment date")
      }

      const doctorIdNum = lockedDoctor
        ? lockedDoctor.id
        : selectedDoctorId !== "ANY"
          ? Number(selectedDoctorId)
          : null

      const identifier = activeHospital.userId || String(activeHospital.id)
      return createPublicHospitalBooking(identifier, {
        patientName: cleanName,
        mobileNumber: cleanMobile,
        doctorId: doctorIdNum,
        preferredDate,
        timeSlot,
        reason: reason.trim() || null,
      })
    },
    onSuccess: (res) => {
      setConfirmation(res.data)
      toast.success("Booking request submitted", {
        description: `Reference ${res.data.bookingCode}`,
      })
    },
    onError: (err: Error) => {
      toast.error("Could not submit booking", {
        description: err.message,
      })
    },
  })

  return (
    <div className="bg-[#F7F9FC] pb-24 pt-32 md:pt-38">
      <div className="mx-auto max-w-5xl px-4 md:px-6">
        <div className="mb-6">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0A1630]"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
          {/* Main Form / Confirmation Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_20px_50px_-32px_rgba(10,22,48,0.22)] md:p-8">
            <div className="border-b border-slate-100 pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#0496FD]">
                <CalendarCheck className="h-4 w-4" />
                Free Appointment Request
              </div>
              <h1 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630] md:text-3xl">
                {confirmation ? "Booking Request Sent" : heading}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {confirmation
                  ? "No payment required online. The hospital team will confirm your slot shortly."
                  : subheading}
              </p>
            </div>

            {confirmation ? (
              <div className="mt-6 space-y-6">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600" />
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.08em] text-emerald-700">
                    Booking Reference
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold tracking-wide text-[#0A1630]">
                    {confirmation.bookingCode}
                  </p>
                  <p className="mt-1.5 text-xs text-emerald-800">
                    Status: <strong>Pending confirmation</strong>
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#F7F9FC] p-5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">Hospital</span>
                    <span className="font-semibold text-[#0A1630]">
                      {confirmation.hospital.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">Doctor</span>
                    <span className="font-medium text-[#0A1630]">
                      {confirmation.doctor
                        ? confirmation.doctor.name
                        : "Any available doctor"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      Preferred Date
                    </span>
                    <span className="font-medium text-[#0A1630]">
                      {new Date(confirmation.preferredDate).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          timeZone: "UTC",
                        },
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">Time Slot</span>
                    <span className="font-medium text-[#0A1630]">
                      {formatTimeSlotLabel(confirmation.timeSlot)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl"
                    onClick={() => {
                      setConfirmation(null)
                      setPatientName("")
                      setMobileNumber("")
                      setReason("")
                    }}
                  >
                    Book another appointment
                  </Button>
                  <Button
                    asChild
                    className="rounded-xl bg-[#0A1630] hover:bg-[#0B2E6B]"
                  >
                    <Link href={backHref}>{backLabel}</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  bookingMutation.mutate()
                }}
                className="mt-6 space-y-5"
              >
                {hospitals.length > 1 ? (
                  <div className="space-y-1.5">
                    <Label>Hospital *</Label>
                    <SearchableHospitalPicker
                      hospitals={hospitals}
                      value={selectedHospitalId}
                      onChange={setSelectedHospitalId}
                      disabled={bookingMutation.isPending}
                    />
                  </div>
                ) : activeHospital ? (
                  <div className="space-y-1.5">
                    <Label>Hospital</Label>
                    <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F7F9FC] px-3.5 py-2.5 text-sm">
                      <Building2 className="h-4 w-4 shrink-0 text-[#5FA329]" />
                      <span className="font-semibold text-[#0A1630]">
                        {activeHospital.name}
                      </span>
                    </div>
                  </div>
                ) : null}

                {lockedDoctor ? (
                  <div className="space-y-1.5">
                    <Label>Doctor</Label>
                    <div className="flex items-center gap-2.5 rounded-xl border border-[#0496FD]/30 bg-[#EEF4FF]/60 px-3.5 py-2.5 text-sm">
                      <Stethoscope className="h-4 w-4 shrink-0 text-[#0496FD]" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0A1630]">
                          {lockedDoctor.name}
                        </p>
                        {lockedDoctor.specialization?.name && (
                          <p className="text-[11px] text-slate-600">
                            {lockedDoctor.specialization.name}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  doctors &&
                  doctors.length > 0 && (
                    <div className="space-y-1.5">
                      <Label>Preferred Doctor (optional · searchable)</Label>
                      <SearchableDoctorPicker
                        doctors={doctors}
                        value={selectedDoctorId}
                        onChange={setSelectedDoctorId}
                        disabled={bookingMutation.isPending}
                      />
                    </div>
                  )
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="booking-patient-name">
                      Patient Name *
                    </Label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="booking-patient-name"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Full name"
                        className="h-11 rounded-xl pl-9"
                        required
                        disabled={bookingMutation.isPending}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="booking-mobile">Mobile Number *</Label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="booking-mobile"
                        type="tel"
                        inputMode="numeric"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="h-11 rounded-xl pl-9"
                        required
                        disabled={bookingMutation.isPending}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="booking-date">Preferred Date *</Label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="booking-date"
                      type="date"
                      value={preferredDate}
                      min={localTodayIso()}
                      max={localMaxDateIso()}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="h-11 rounded-xl pl-9"
                      required
                      disabled={bookingMutation.isPending}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Preferred Time Slot *</Label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {TIME_SLOT_OPTIONS.map((slot) => {
                      const active = timeSlot === slot.value
                      return (
                        <button
                          key={slot.value}
                          type="button"
                          onClick={() => setTimeSlot(slot.value)}
                          disabled={bookingMutation.isPending}
                          className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            active
                              ? "border-[#0496FD] bg-[#EEF4FF] text-[#0A1630]"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <p className="flex items-center gap-1.5 text-xs font-semibold">
                            <Clock className="h-3.5 w-3.5 text-[#0496FD]" />
                            {slot.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {slot.hint}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="booking-reason">
                    Symptoms / Reason for Visit (optional)
                  </Label>
                  <Textarea
                    id="booking-reason"
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Briefly describe your concern or checkup request..."
                    className="rounded-xl"
                    disabled={bookingMutation.isPending}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <ShieldCheck className="h-4 w-4 text-[#5FA329]" />
                    No login or OTP needed · Free booking
                  </span>
                  <Button
                    type="submit"
                    className="h-11 rounded-full bg-[#0A1630] px-6 text-sm font-semibold hover:bg-[#0B2E6B]"
                    disabled={bookingMutation.isPending || !activeHospital}
                  >
                    {bookingMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <CalendarCheck className="mr-2 h-4 w-4 text-[#7CC242]" />
                        Confirm Free Booking
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Right Summary Sidebar */}
          <aside className="space-y-4">
            {activeHospital && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5FA329]">
                  Selected Hospital
                </p>
                <h2 className="font-display mt-1.5 text-lg font-semibold text-[#0A1630]">
                  {activeHospital.name}
                </h2>
                {activeHospital.address && (
                  <a
                    href={buildGoogleMapsUrl(
                      activeHospital.name,
                      activeHospital.address,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex items-start gap-2 text-xs text-slate-600 hover:text-[#0496FD] hover:underline"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0496FD]" />
                    <span>{activeHospital.address}</span>
                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                  </a>
                )}
                {activeHospital.helplineNumber && (
                  <a
                    href={buildTelUrl(activeHospital.helplineNumber)}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F7F9FC] px-3.5 py-2 text-xs font-semibold text-[#0A1630] hover:border-[#5FA329]/50 hover:text-[#356812]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#5FA329]" />
                    24/7 Helpline: {activeHospital.helplineNumber}
                  </a>
                )}
              </div>
            )}

            {activeDoctor && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0496FD]">
                  Selected Doctor
                </p>
                <h3 className="font-display mt-1.5 text-lg font-semibold text-[#0A1630]">
                  {activeDoctor.name}
                </h3>
                {activeDoctor.specialization?.name && (
                  <p className="mt-0.5 text-xs font-medium text-slate-600">
                    {activeDoctor.specialization.name}
                  </p>
                )}
                {activeDoctor.education &&
                  activeDoctor.education.length > 0 && (
                    <p className="mt-2 text-xs text-slate-500">
                      {activeDoctor.education.join(", ")}
                    </p>
                  )}
              </div>
            )}

            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <h3 className="font-display text-sm font-semibold text-[#0A1630]">
                How booking works
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EEF4FF] text-[10px] font-bold text-[#0496FD]">
                    1
                  </span>
                  Submit your preferred date, time slot, and contact number — no login needed.
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#EEF4FF] text-[10px] font-bold text-[#0496FD]">
                    2
                  </span>
                  You immediately receive a booking reference code (e.g. BK-XXXXXX).
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#F1F8E9] text-[10px] font-bold text-[#5FA329]">
                    3
                  </span>
                  The hospital desk confirms your exact visit timing via phone.
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
