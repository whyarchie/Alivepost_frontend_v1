"use client"

import { useState, useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { motion, AnimatePresence } from "framer-motion"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { PatientSummaryView } from "@/components/patient-summary-view"
import {
  Phone, Search, ArrowLeft, Activity, Pill, Plus, Building2, FileText,
  AlertCircle, Loader2, X, ListChecks, Sparkles, Trash2,
  Download, NotebookPen, CalendarPlus, ChevronRight, Copy, Stethoscope, UserSearch,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import {
  Dialog, DialogContent, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog"
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import {
  searchPatientByMobile,
  createMedicalHistory,
  createPatientCondition,
  assignMedicine,
  searchDisease,
  searchMedicine,
  searchDoctors,
  getPatientList,
  getPatientSummary,
  hospitalDeletePatient,
  getHospitalMe,
  extendPatientCondition,
  updateConditionRecommendation,
  type PatientSummary,
} from "@/lib/api"
import { downloadPatientInvoice } from "@/lib/invoice"
import {
  addUtcCalendarDays,
  getPaidConditionWindow,
  isDateInsidePaidWindow,
  toUtcDateKey,
  utcCalendarDaysBetween,
} from "@/lib/condition-window"
import { EmptyState, PageContainer, PageHeader, StatusPill } from "@/components/dashboard/kit"
import {
  Callout, DatePickerField, DialogIconHeader, SectionHeader, StatusBadge, SuggestionList,
} from "@/components/dashboard/patients/shared"
import { ProgressCalendar } from "@/components/dashboard/patients/progress-calendar"
import { PatientDirectory } from "@/components/dashboard/patients/patient-directory"
import {
  ConditionCard, HistoryTimeline, MedicineCard, PatientProfileHeader, type ProfileStat,
} from "@/components/dashboard/patients/profile-sections"

// ─── Zod Schemas ─────────────────────────────────────────────────

const phoneSchema = z.object({
  mobileNumber: z.string().min(10, "Enter a valid mobile number"),
})

const medicalHistorySchema = z.object({
  diseaseId: z.string().min(1, "Select a disease"),
  description: z.string().optional(),
  startDate: z.date({ required_error: "Start date is required" }),
  endDate: z.date().optional(),
})

const conditionSchema = z.object({
  hospitalPatientId: z.string().trim().min(1, "Hospital patient ID is required"),
  diseaseId: z.string().min(1, "Select a disease"),
  status: z.enum(["STABLE", "CRITICAL", "RECOVERED"], {
    required_error: "Select a status",
  }),
  startDate: z.date({ required_error: "Start date is required" }),
  endDate: z.date({ required_error: "End date is required" }),
  doctorId: z.string().min(1, "Select a doctor"),
}).refine((data) => data.endDate >= data.startDate, {
  message: "End date cannot be before start date",
  path: ["endDate"],
})

const medicineAssignSchema = z.object({
  medicineId: z.string().min(1, "Select a medicine"),
  quantity: z.string().min(1, "Enter quantity"),
  tillDate: z.date({ required_error: "Till date is required" }),
  timings: z.array(z.string().regex(/^(\d|[01]\d|2[0-3]):([0-5]\d)$/, "Invalid time (HH:mm)")).min(1, "Select at least one timing"),
})

const conditionExtensionSchema = z.object({
  endDate: z.date({ required_error: "New end date is required" }),
})

const recommendationSchema = z.object({
  doctorRecommendation: z.string().max(2000, "Too long (max 2000 characters)").optional(),
  invoiceRecommendation: z.string().max(2000, "Too long (max 2000 characters)").optional(),
})

// ─── Helpers ─────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}

// ═══════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═══════════════════════════════════════════════════════════

export default function PatientsPage() {
  const queryClient = useQueryClient()
  const [mobileNumber, setMobileNumber] = useState<string | null>(null)
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false)
  const [conditionDialogOpen, setConditionDialogOpen] = useState(false)
  const [medicineDialogOpen, setMedicineDialogOpen] = useState(false)
  const [extensionDialogOpen, setExtensionDialogOpen] = useState(false)
  const [extensionCondition, setExtensionCondition] = useState<any | null>(null)
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false)
  const [summaryData, setSummaryData] = useState<PatientSummary | null>(null)
  const [selectedConditionId, setSelectedConditionId] = useState<number | null>(null)
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false)
  const [recommendationDialogOpen, setRecommendationDialogOpen] = useState(false)
  const [recommendationConditionId, setRecommendationConditionId] = useState<number | null>(null)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)


  // Paginated patient list query
  const patientListQuery = useQuery({
    queryKey: ["patient-list", page, limit],
    queryFn: () => getPatientList(page, limit),
  })

  // Own hospital profile — wallet balance (paise) and per-day patient cost
  // (rupees), used to show the enrollment cost before adding a condition.
  const hospitalMeQuery = useQuery({
    queryKey: ["hospital-me"],
    queryFn: getHospitalMe,
  })

  // Search inputs for selects
  const [diseaseSearch, setDiseaseSearch] = useState("")
  const [medicineSearch, setMedicineSearch] = useState("")
  const [doctorSearch, setDoctorSearch] = useState("")

  // Autocomplete dropdown open states
  const [diseaseOpen, setDiseaseOpen] = useState(false)
  const [medicineOpen, setMedicineOpen] = useState(false)
  const [doctorOpen, setDoctorOpen] = useState(false)

  const debouncedDiseaseSearch = useDebounce(diseaseSearch, 300)
  const debouncedMedicineSearch = useDebounce(medicineSearch, 300)
  const debouncedDoctorSearch = useDebounce(doctorSearch, 300)

  // API queries for search dropdowns
  const diseaseQuery = useQuery({
    queryKey: ["disease-search", debouncedDiseaseSearch],
    queryFn: () => searchDisease(debouncedDiseaseSearch),
    enabled: debouncedDiseaseSearch.length > 0,
  })
  const medicineQuery = useQuery({
    queryKey: ["medicine-search", debouncedMedicineSearch],
    queryFn: () => searchMedicine(debouncedMedicineSearch),
    enabled: debouncedMedicineSearch.length > 0,
  })
  const doctorQuery = useQuery({
    queryKey: ["doctor-search", debouncedDoctorSearch],
    queryFn: () => searchDoctors(debouncedDoctorSearch),
    enabled: debouncedDoctorSearch.length > 0,
  })

  // Patient data query — searches by mobile number
  const patientQuery = useQuery({
    queryKey: ["patient-search-mobile", mobileNumber],
    queryFn: () => searchPatientByMobile(mobileNumber!),
    enabled: mobileNumber !== null,
  })

  // ── Phone Search Form ────────────────────────────────────
  const phoneForm = useForm<z.infer<typeof phoneSchema>>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { mobileNumber: "" },
  })

  const watchMobile = phoneForm.watch("mobileNumber")
  const debouncedMobile = useDebounce(watchMobile, 500)

  useEffect(() => {
    if (debouncedMobile && debouncedMobile.length >= 10) {
      setMobileNumber(debouncedMobile)
    }
  }, [debouncedMobile])

  function handleSearch(values: z.infer<typeof phoneSchema>) {
    setMobileNumber(values.mobileNumber)
  }

  // Auto-open a patient's profile when arriving with a ?mobile= query param
  // (e.g. redirect right after creating a patient).
  useEffect(() => {
    const mobile = new URLSearchParams(window.location.search).get("mobile")
    if (mobile) {
      setMobileNumber(mobile)
      phoneForm.setValue("mobileNumber", mobile)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleBack() {
    setMobileNumber(null)
    phoneForm.reset()
  }

  // ── Medical History Form ─────────────────────────────────
  const historyForm = useForm<z.infer<typeof medicalHistorySchema>>({
    resolver: zodResolver(medicalHistorySchema),
    defaultValues: { description: "" },
  })

  const patient = patientQuery.data?.data
  const conditions = patient?.conditions || []
  const selectedCondition = conditions.find(
    (condition: any) => condition.id === selectedConditionId,
  )
  const selectedConditionWindow = getPaidConditionWindow(selectedCondition)

  const historyMutation = useMutation({
    mutationFn: (values: z.infer<typeof medicalHistorySchema>) =>
      createMedicalHistory({
        diseaseId: parseInt(values.diseaseId),
        patientId: patient?.id,
        description: values.description,
        startDate: values.startDate.toISOString(),
        endDate: values.endDate?.toISOString(),
      }),
    onSuccess: () => {
      toast.success("Medical History Added")
      historyForm.reset()
      setHistoryDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["patient-search-mobile", mobileNumber] })
    },
    onError: (error: Error) => {
      toast.error("Failed to add medical history", { description: error.message })
    },
  })

  // ── Condition Form ───────────────────────────────────────
  const conditionForm = useForm<z.infer<typeof conditionSchema>>({
    resolver: zodResolver(conditionSchema),
    defaultValues: { hospitalPatientId: "" },
  })

  function handleConditionDialogOpenChange(open: boolean) {
    setConditionDialogOpen(open)
    if (!open) {
      conditionForm.reset()
      setDiseaseSearch("")
      setDoctorSearch("")
      setDiseaseOpen(false)
      setDoctorOpen(false)
    }
  }

  const conditionMutation = useMutation({
    mutationFn: (values: z.infer<typeof conditionSchema>) =>
      createPatientCondition({
        patientId: patient?.id,
        diseaseId: parseInt(values.diseaseId),
        hospitalId: 1, // Must be positive for Zod schema; backend overrides with user.id
        hospitalPatientId: values.hospitalPatientId,
        doctorId: parseInt(values.doctorId),
        status: values.status,
        startDate: values.startDate.toISOString(),
        endDate: values.endDate.toISOString(),
      }),
    onSuccess: (res) => {
      const billing = res?.data?.billing
      toast.success("Condition Added", {
        description: billing
          ? `Charged ₹${(billing.charged / 100).toLocaleString("en-IN")} now (50% of ₹${(billing.totalCost / 100).toLocaleString("en-IN")} for ${billing.days} day(s)). Wallet balance: ₹${(billing.balance / 100).toLocaleString("en-IN")}`
          : undefined,
      })
      handleConditionDialogOpenChange(false)
      queryClient.invalidateQueries({ queryKey: ["patient-search-mobile", mobileNumber] })
      // Enrollment deducted from the wallet — refresh the cached balance.
      queryClient.invalidateQueries({ queryKey: ["hospital-me"] })
    },
    onError: (error: Error) => {
      toast.error("Failed to add condition", { description: error.message })
    },
  })

  // ── Paid Condition Extension Form ──────────────────────────
  const extensionForm = useForm<z.infer<typeof conditionExtensionSchema>>({
    resolver: zodResolver(conditionExtensionSchema),
  })
  const extensionEndDate = extensionForm.watch("endDate")
  const extensionWindow = getPaidConditionWindow(extensionCondition)
  const extensionMinimumDate = extensionWindow
    ? addUtcCalendarDays(extensionWindow.end, 1)
    : null
  const extensionEndDateKey = toUtcDateKey(extensionEndDate)
  const extensionAddedDays =
    extensionWindow && extensionEndDateKey
      ? utcCalendarDaysBetween(extensionWindow.end, extensionEndDateKey)
      : null
  const extensionPerDayCost = hospitalMeQuery.data?.data?.perDayPatientCost
  const extensionTotalCost =
    extensionAddedDays && extensionAddedDays > 0 && typeof extensionPerDayCost === "number"
      ? extensionAddedDays * extensionPerDayCost
      : null
  const extensionUpfrontCost =
    extensionTotalCost === null ? null : extensionTotalCost / 2
  const extensionInsufficient =
    extensionUpfrontCost !== null &&
    extensionUpfrontCost * 100 > (hospitalMeQuery.data?.data?.balance ?? 0)

  function openExtensionDialog(condition: any) {
    const window = getPaidConditionWindow(condition)
    const firstExtensionDay = window
      ? addUtcCalendarDays(window.end, 1)
      : null

    setExtensionCondition(condition)
    extensionForm.reset({
      endDate: firstExtensionDay
        ? new Date(`${firstExtensionDay}T00:00:00.000Z`)
        : undefined,
    })
    setExtensionDialogOpen(true)
  }

  function handleExtensionDialogOpenChange(open: boolean) {
    setExtensionDialogOpen(open)
    if (!open) {
      setExtensionCondition(null)
      extensionForm.reset()
    }
  }

  const extensionMutation = useMutation({
    mutationFn: (values: z.infer<typeof conditionExtensionSchema>) =>
      extendPatientCondition({
        patientConditionId: extensionCondition!.id,
        endDate: values.endDate.toISOString(),
      }),
    onSuccess: (res) => {
      const billing = res.data.billing
      toast.success("Condition extended", {
        description: `Added ${billing.addedDays} day(s) and charged ₹${(billing.charged / 100).toLocaleString("en-IN")}. Wallet balance: ₹${(billing.balance / 100).toLocaleString("en-IN")}.`,
      })
      handleExtensionDialogOpenChange(false)
      queryClient.invalidateQueries({ queryKey: ["patient-search-mobile", mobileNumber] })
      queryClient.invalidateQueries({ queryKey: ["patient-list"] })
      queryClient.invalidateQueries({ queryKey: ["hospital-me"] })
    },
    onError: (error: Error) => {
      toast.error("Failed to extend condition", { description: error.message })
    },
  })

  function handleExtensionSubmit(
    values: z.infer<typeof conditionExtensionSchema>,
  ) {
    const newEndDate = toUtcDateKey(values.endDate)
    if (!extensionWindow || !newEndDate || newEndDate <= extensionWindow.end) {
      extensionForm.setError("endDate", {
        message: extensionWindow
          ? `Choose a date after ${extensionWindow.end}`
          : "Condition has an invalid paid date window",
      })
      return
    }

    extensionMutation.mutate(values)
  }

  // ── Medicine Assign Form ─────────────────────────────────
  const medicineForm = useForm<z.infer<typeof medicineAssignSchema>>({
    resolver: zodResolver(medicineAssignSchema),
    defaultValues: { quantity: "1", timings: [] },
  })

  useEffect(() => {
    if (medicineDialogOpen) {
      medicineForm.reset({ quantity: "1", timings: [] })
    }
  }, [medicineDialogOpen, medicineForm])

  const assignMutation = useMutation({
    mutationFn: (values: z.infer<typeof medicineAssignSchema>) =>
      assignMedicine({
        patientConditionId: selectedConditionId!,
        medicines: [{
          medicineId: parseInt(values.medicineId),
          quantity: parseInt(values.quantity),
          tillDate: values.tillDate.toISOString(),
          timings: values.timings.map(t => /^\d:[0-5]\d$/.test(t) ? `0${t}` : t),
        }],
      }),
    onSuccess: () => {
      toast.success("Medicine Assigned")
      medicineForm.reset({ quantity: "1", timings: [] })
      setMedicineDialogOpen(false)
      setSelectedConditionId(null)
      queryClient.invalidateQueries({ queryKey: ["patient-search-mobile", mobileNumber] })
    },
    onError: (error: Error) => {
      toast.error("Failed to assign medicine", { description: error.message })
    },
  })

  function handleMedicineSubmit(values: z.infer<typeof medicineAssignSchema>) {
    if (!selectedConditionWindow) {
      toast.error("The selected condition has an invalid paid date window")
      return
    }

    if (!isDateInsidePaidWindow(values.tillDate, selectedConditionWindow)) {
      medicineForm.setError("tillDate", {
        message: `Till date must be between ${selectedConditionWindow.start} and ${selectedConditionWindow.end}`,
      })
      return
    }

    assignMutation.mutate(values)
  }

  // ── Recommendation / Invoice-notes Form ──────────────────
  const recommendationForm = useForm<z.infer<typeof recommendationSchema>>({
    resolver: zodResolver(recommendationSchema),
    defaultValues: { doctorRecommendation: "", invoiceRecommendation: "" },
  })

  // Open the notes dialog for a condition, pre-filled with its saved notes.
  function openRecommendationDialog(condition: any) {
    setRecommendationConditionId(condition.id)
    recommendationForm.reset({
      doctorRecommendation: condition.DoctorReccommendation ?? "",
      invoiceRecommendation: condition.invoiceRecommendation ?? "",
    })
    setRecommendationDialogOpen(true)
  }

  const recommendationMutation = useMutation({
    mutationFn: (values: z.infer<typeof recommendationSchema>) =>
      updateConditionRecommendation({
        conditionId: recommendationConditionId!,
        doctorRecommendation: values.doctorRecommendation ?? "",
        invoiceRecommendation: values.invoiceRecommendation ?? "",
      }),
    onSuccess: () => {
      toast.success("Invoice notes saved")
      setRecommendationDialogOpen(false)
      setRecommendationConditionId(null)
      queryClient.invalidateQueries({ queryKey: ["patient-search-mobile", mobileNumber] })
    },
    onError: (error: Error) => {
      toast.error("Failed to save notes", { description: error.message })
    },
  })

  // ── Download Invoice ─────────────────────────────────────
  // Builds a print-ready invoice from the already-loaded patient data and the
  // hospital's own profile (letterhead), then opens the print/Save-as-PDF flow.
  function handleDownloadInvoice() {
    if (!patient) return
    const opened = downloadPatientInvoice(patient, hospitalMeQuery.data?.data)
    if (!opened) {
      toast.error("Couldn't open the invoice", {
        description: "Allow pop-ups for this site, then try again.",
      })
    }
  }

  // ── Download / print the summary report ──────────────────
  // The report module (and react-dom/server for the narrative) loads lazily.
  const [summaryPrinting, setSummaryPrinting] = useState(false)
  async function handleDownloadSummary() {
    if (!summaryData || !patient) return
    setSummaryPrinting(true)
    try {
      const { downloadPatientSummary } = await import("@/lib/patient-summary-report")
      if (!downloadPatientSummary(summaryData, patient, hospitalMeQuery.data?.data)) {
        toast.error("Couldn't open the summary report", {
          description: "Allow pop-ups for this site, then try again.",
        })
      }
    } catch (error) {
      toast.error("Couldn't build the summary report", {
        description: error instanceof Error ? error.message : undefined,
      })
    } finally {
      setSummaryPrinting(false)
    }
  }

  // ── Summary Mutation ─────────────────────────────────────
  const summaryMutation = useMutation({
    mutationFn: (patientId: number) => getPatientSummary(patientId),
    onSuccess: (data) => {
      setSummaryData(data.data)
      setSummaryDialogOpen(true)
      toast.success("Profile summary generated")
    },
    onError: (error: Error) => {
      toast.error("Failed to generate summary", { description: error.message })
    },
  })

  // ── Remove-from-care Mutation ────────────────────────────
  // The backend decides whether this removes only our hospital's conditions
  // (patient stays, enrolled elsewhere) or the whole patient record.
  const removePatientMutation = useMutation({
    mutationFn: (patientId: number) => hospitalDeletePatient(patientId),
    onSuccess: (res) => {
      setRemoveDialogOpen(false)
      if (res.data.deleted === "patient") {
        toast.success("Patient removed", {
          description: `Your hospital was ${patient?.name ?? "the patient"}'s only enrollment, so the full record was deleted.`,
        })
      } else {
        toast.success("Removed from your care", {
          description: `${res.data.conditionsDeleted} condition(s) under your hospital were removed. The patient remains enrolled with other hospitals.`,
        })
      }
      queryClient.invalidateQueries({ queryKey: ["patient-list"] })
      queryClient.invalidateQueries({ queryKey: ["patient-search-mobile", mobileNumber] })
      handleBack()
    },
    onError: (error: Error) => {
      toast.error("Failed to remove patient", { description: error.message })
    },
  })

  const medicalHistory = patient?.medicalHistory || []
  const medicinesCount = conditions.reduce((acc: number, c: any) => acc + (c.medicineAlloted?.length || 0), 0)
  const progressCount = conditions.reduce((acc: number, c: any) => acc + (c.patientProgress?.length || 0), 0)


  // Profile tab is controlled so the header stat strip can switch sections.
  // Reset to Conditions whenever a different patient is opened.
  const [profileTab, setProfileTab] = useState("conditions")
  useEffect(() => {
    setProfileTab("conditions")
  }, [mobileNumber])

  const profileStats: ProfileStat[] = [
    { key: "conditions", label: "Conditions", value: conditions.length, icon: Activity },
    { key: "medicines", label: "Medicines", value: medicinesCount, icon: Pill },
    { key: "progress", label: "Check-ins", value: progressCount, icon: ListChecks },
    { key: "history", label: "History", value: medicalHistory.length, icon: FileText },
  ]

  const listPagination = patientListQuery.data?.data?.pagination

  // ═══════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════

  return (
    <PageContainer>
      <AnimatePresence mode="wait">
        {!mobileNumber ? (
          /* ──── STEP 1: SEARCH & DIRECTORY ──── */
          <motion.div
            key="search"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            <PageHeader
              eyebrow="Patient care"
              title="Patients"
              description="Search by mobile number, or open a profile from your directory."
            />

            {/* Search toolbar */}
            <div className="rounded-2xl border border-border bg-card p-3 shadow-[0_1px_2px_rgba(10,22,48,0.04)] md:p-4">
              <Form {...phoneForm}>
                <form onSubmit={phoneForm.handleSubmit(handleSearch)} className="flex items-start gap-2 md:gap-3">
                  <FormField
                    control={phoneForm.control}
                    name="mobileNumber"
                    render={({ field }) => (
                      <FormItem className="flex-1 space-y-1">
                        <FormLabel className="sr-only">Mobile Number</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              placeholder="Search by mobile number, e.g. 9876543210"
                              inputMode="tel"
                              autoComplete="off"
                              className="h-10 rounded-xl border-border bg-brand-mist/60 pl-10 text-sm shadow-none focus-visible:bg-white"
                              {...field}
                            />
                          </div>
                        </FormControl>
                        <FormMessage className="pl-1" />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="h-10 gap-1.5 rounded-xl px-4 font-medium"
                    disabled={patientQuery.isLoading}
                  >
                    {patientQuery.isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Phone className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">Find patient</span>
                  </Button>
                </form>
              </Form>
            </div>

            {/* PATIENT LIST */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[15px] font-semibold text-foreground">Directory</h2>
                {listPagination && (
                  <span className="text-[13px] tabular-nums text-muted-foreground">
                    {listPagination.total} patient{listPagination.total === 1 ? "" : "s"}
                  </span>
                )}
              </div>
              <PatientDirectory
                isLoading={patientListQuery.isLoading}
                isError={patientListQuery.isError}
                error={patientListQuery.error}
                patients={patientListQuery.data?.data?.patients}
                pagination={listPagination}
                page={page}
                limit={limit}
                onPageChange={setPage}
                onLimitChange={(value) => {
                  setLimit(value)
                  setPage(1)
                }}
                onOpen={(mobile) => setMobileNumber(mobile)}
              />
            </div>
          </motion.div>
        ) : patientQuery.isLoading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col gap-6"
          >
            <Skeleton className="h-8 w-40 rounded-lg" />
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center gap-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-7 w-56" />
                  <Skeleton className="h-4 w-72" />
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}
              </div>
            </div>
            <Skeleton className="h-48 rounded-2xl" />
          </motion.div>
        ) : patientQuery.isError ? (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-1 flex-col justify-center"
          >
            <EmptyState
              icon={UserSearch}
              title="Patient not found"
              description={(patientQuery.error as Error)?.message}
              action={
                <Button variant="outline" className="gap-1.5 rounded-lg" onClick={handleBack}>
                  <ArrowLeft className="h-4 w-4" /> Back to search
                </Button>
              }
            />
          </motion.div>
        ) : patient ? (
          /* ──── STEP 2: PATIENT PROFILE ──── */
          <motion.div
            key="profile"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            <nav className="flex items-center gap-1 text-sm" aria-label="Breadcrumb">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBack}
                className="-ml-2 gap-1.5 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" /> Patients
              </Button>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
              <span className="truncate font-medium text-foreground">{patient.name}</span>
            </nav>

            <PatientProfileHeader
              patient={patient}
              conditions={conditions}
              stats={profileStats}
              activeStat={profileTab}
              onStatClick={setProfileTab}
              actions={
                <>
                  <Button
                    size="sm"
                    className="h-9 gap-1.5 rounded-lg"
                    onClick={() => summaryMutation.mutate(patient.id)}
                    disabled={summaryMutation.isPending}
                  >
                    {summaryMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-brand-green" />
                    )}
                    {summaryMutation.isPending ? "Generating..." : "Generate Summary"}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 gap-1.5 rounded-lg"
                    onClick={handleDownloadInvoice}
                  >
                    <Download className="h-4 w-4" /> Invoice
                  </Button>

                  <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-9 gap-1.5 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setRemoveDialogOpen(true)}
                    >
                      <Trash2 className="h-4 w-4" /> Remove from care
                    </Button>
                    <AlertDialogContent className="rounded-2xl">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="font-display tracking-[-0.02em]">
                          Remove {patient.name} from your care?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          This removes the patient&apos;s enrollment with your hospital. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <div className="space-y-2.5 rounded-xl border border-border bg-brand-mist p-3.5 text-sm text-muted-foreground">
                        <p className="flex gap-2.5">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                          If they are also enrolled with other hospitals, only your hospital&apos;s conditions are removed.
                        </p>
                        <p className="flex gap-2.5">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                          If yours is their only enrollment, the entire patient record — conditions, progress and history — is permanently deleted.
                        </p>
                      </div>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={removePatientMutation.isPending}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(e) => { e.preventDefault(); removePatientMutation.mutate(patient.id) }}
                          className="bg-destructive text-white hover:bg-destructive/90"
                          disabled={removePatientMutation.isPending}
                        >
                          {removePatientMutation.isPending ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Removing...</>
                          ) : "Remove patient"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              }
            />

            {/* Summary Dialog */}
            <Dialog open={summaryDialogOpen} onOpenChange={setSummaryDialogOpen}>
              <DialogContent className="max-h-[88vh] overflow-y-auto rounded-2xl sm:max-w-4xl">
                <DialogIconHeader
                  icon={Sparkles}
                  title={<>Patient summary · {patient.name}</>}
                  description="Auto-generated comprehensive patient profile"
                />
                {summaryData && <PatientSummaryView summary={summaryData} patient={patient} />}
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => {
                      navigator.clipboard.writeText(summaryData?.summaryMarkdown || "")
                      toast.success("Summary copied to clipboard")
                    }}
                  >
                    <Copy className="h-4 w-4" /> Copy to Clipboard
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-1.5"
                    onClick={handleDownloadSummary}
                    disabled={!summaryData || summaryPrinting}
                  >
                    <Download className="h-4 w-4" /> {summaryPrinting ? "Preparing..." : "Download / Print"}
                  </Button>
                  <Button type="button" variant="default" onClick={() => setSummaryDialogOpen(false)}>
                    Close
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Tabs — navigation lives in the header stat strip above */}
            <Tabs value={profileTab} onValueChange={setProfileTab} className="w-full">
              {/* ────── CONDITIONS TAB ────── */}
              <TabsContent value="conditions" className="mt-0 space-y-4">
                <SectionHeader
                  title="Conditions"
                  description="Active diseases, treatment windows and care instructions"
                  action={
                    <Dialog open={conditionDialogOpen} onOpenChange={handleConditionDialogOpenChange}>
                      <DialogTrigger asChild>
                        <Button size="sm" className="h-9 gap-1.5 rounded-lg">
                          <Plus className="h-4 w-4" /> Add Condition
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="rounded-2xl sm:max-w-lg">
                        <DialogIconHeader
                          icon={Activity}
                          title="Add Condition"
                          description="Record a new condition for this patient."
                        />
                        <Form {...conditionForm}>
                          <form onSubmit={conditionForm.handleSubmit((v) => conditionMutation.mutate(v))} className="space-y-4">
                            <FormField
                              control={conditionForm.control}
                              name="hospitalPatientId"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Hospital Patient ID <span className="text-destructive">*</span></FormLabel>
                                  <FormControl>
                                    <Input placeholder="e.g. HOSP-12345" autoComplete="off" required {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField control={conditionForm.control} name="diseaseId" render={({ field }) => (
                              <FormItem className="relative">
                                <FormLabel>Disease <span className="text-destructive">*</span></FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Search disease..."
                                    required
                                    value={diseaseSearch}
                                    onChange={(e) => {
                                      field.onChange("")
                                      setDiseaseSearch(e.target.value)
                                      setDiseaseOpen(true)
                                    }}
                                    onFocus={() => setDiseaseOpen(true)}
                                  />
                                </FormControl>
                                {diseaseOpen && diseaseSearch.length > 0 && (
                                  <SuggestionList
                                    loading={diseaseQuery.isLoading}
                                    items={diseaseQuery.data?.data}
                                    emptyText="No diseases found."
                                    selectedValue={field.value}
                                    renderLabel={(d: any) => <>{d.name} ({d.type})</>}
                                    onSelect={(d: any) => {
                                      field.onChange(String(d.id))
                                      setDiseaseSearch(d.name)
                                      setDiseaseOpen(false)
                                    }}
                                  />
                                )}
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={conditionForm.control} name="status" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Status <span className="text-destructive">*</span></FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} required>
                                  <FormControl><SelectTrigger aria-required="true" className="w-full"><SelectValue placeholder="Select status" /></SelectTrigger></FormControl>
                                  <SelectContent>
                                    <SelectItem value="STABLE">Stable</SelectItem>
                                    <SelectItem value="CRITICAL">Critical</SelectItem>
                                    <SelectItem value="RECOVERED">Recovered</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <div className="grid grid-cols-2 gap-4">
                              <FormField control={conditionForm.control} name="startDate" render={({ field }) => (
                                <DatePickerField field={field} label="Start Date" required />
                              )} />
                              <FormField control={conditionForm.control} name="endDate" render={({ field }) => (
                                <DatePickerField
                                  field={field}
                                  label="End Date"
                                  required
                                  minDate={conditionForm.watch("startDate")}
                                />
                              )} />
                            </div>
                            {(() => {
                              // Enrollment is billed per day (inclusive of start and end
                              // date) at the hospital's per-day cost; half of the total is
                              // deducted from the wallet up front.
                              const hosp = hospitalMeQuery.data?.data
                              const start = conditionForm.watch("startDate")
                              const end = conditionForm.watch("endDate")
                              if (!hosp || !start || !end) return null
                              const startKey = toUtcDateKey(start)
                              const endKey = toUtcDateKey(end)
                              if (!startKey || !endKey) return null
                              const dayDifference = utcCalendarDaysBetween(startKey, endKey)
                              if (dayDifference === null || dayDifference < 0) return null
                              const days = dayDifference + 1
                              const cost = days * hosp.perDayPatientCost
                              const upfront = cost / 2
                              const insufficient = upfront * 100 > hosp.balance
                              return (
                                <Callout tone={insufficient ? "danger" : "neutral"}>
                                  <p>
                                    Enrollment cost: {days} day(s) × ₹{hosp.perDayPatientCost.toLocaleString("en-IN")} ={" "}
                                    <span className="font-semibold text-foreground">₹{cost.toLocaleString("en-IN")}</span>
                                    {" "}· 50% now:{" "}
                                    <span className="font-semibold text-foreground">₹{upfront.toLocaleString("en-IN")}</span>
                                  </p>
                                  <p className="mt-1 text-xs">
                                    {insufficient
                                      ? `Insufficient wallet balance (₹${(hosp.balance / 100).toLocaleString("en-IN")}). Top up in Billing & Wallet before enrolling.`
                                      : `Half of the total is deducted from your wallet now (balance ₹${(hosp.balance / 100).toLocaleString("en-IN")}).`}
                                  </p>
                                </Callout>
                              )
                            })()}
                            <FormField control={conditionForm.control} name="doctorId" render={({ field }) => (
                              <FormItem className="relative">
                                <FormLabel>Doctor <span className="text-destructive">*</span></FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Search doctor by name or username..."
                                    required
                                    value={doctorSearch}
                                    onChange={(e) => {
                                      field.onChange("")
                                      setDoctorSearch(e.target.value)
                                      setDoctorOpen(true)
                                    }}
                                    onFocus={() => setDoctorOpen(true)}
                                  />
                                </FormControl>
                                {doctorOpen && doctorSearch.length > 0 && (
                                  <SuggestionList
                                    loading={doctorQuery.isLoading}
                                    items={doctorQuery.data?.data}
                                    emptyText="No linked doctors found."
                                    selectedValue={field.value}
                                    renderLabel={(d: any) => (
                                      <span className="flex min-w-0 items-center gap-2">
                                        <Stethoscope className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                        <span className="truncate font-medium">{d.name}</span>
                                        {d.specialization?.name && (
                                          <span className="truncate text-xs text-muted-foreground">
                                            · {d.specialization.name}
                                          </span>
                                        )}
                                      </span>
                                    )}
                                    onSelect={(d: any) => {
                                      field.onChange(String(d.id))
                                      setDoctorSearch(d.name)
                                      setDoctorOpen(false)
                                    }}
                                  />
                                )}
                                <FormMessage />
                              </FormItem>
                            )} />
                            <DialogFooter>
                              <Button type="submit" className="w-full" disabled={conditionMutation.isPending}>
                                {conditionMutation.isPending ? (
                                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                                ) : "Save Condition"}
                              </Button>
                            </DialogFooter>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                  }
                />

                {/* Paid Condition Extension Dialog */}
                <Dialog open={extensionDialogOpen} onOpenChange={handleExtensionDialogOpenChange}>
                  <DialogContent className="rounded-2xl sm:max-w-lg">
                    <DialogIconHeader
                      icon={CalendarPlus}
                      title="Extend Paid Condition Window"
                      description={<>Add paid treatment days for {extensionCondition?.disease?.name || "this condition"} before scheduling later medicines or check-ins.</>}
                    />
                    <Form {...extensionForm}>
                      <form onSubmit={extensionForm.handleSubmit(handleExtensionSubmit)} className="space-y-4">
                        {extensionWindow && (
                          <Callout>
                            Currently paid from <span className="font-medium text-foreground">{extensionWindow.start}</span>
                            {" "}through <span className="font-medium text-foreground">{extensionWindow.end}</span>.
                          </Callout>
                        )}
                        <FormField
                          control={extensionForm.control}
                          name="endDate"
                          render={({ field }) => (
                            <DatePickerField
                              field={field}
                              label="New End Date"
                              required
                              minDate={extensionMinimumDate}
                              description="Only the additional calendar days are charged."
                            />
                          )}
                        />
                        {extensionAddedDays !== null &&
                          extensionAddedDays > 0 &&
                          typeof extensionPerDayCost === "number" &&
                          extensionTotalCost !== null &&
                          extensionUpfrontCost !== null && (
                          <Callout tone={extensionInsufficient ? "danger" : "neutral"}>
                            <p>
                              Extension cost: {extensionAddedDays} day(s) × ₹{extensionPerDayCost.toLocaleString("en-IN")} ={" "}
                              <span className="font-semibold text-foreground">₹{extensionTotalCost.toLocaleString("en-IN")}</span>
                              {" "}· 50% now:{" "}
                              <span className="font-semibold text-foreground">₹{extensionUpfrontCost.toLocaleString("en-IN")}</span>
                            </p>
                            <p className="mt-1 text-xs">
                              {extensionInsufficient
                                ? `Insufficient wallet balance (₹${((hospitalMeQuery.data?.data?.balance ?? 0) / 100).toLocaleString("en-IN")}). Top up before extending.`
                                : `Current wallet balance: ₹${((hospitalMeQuery.data?.data?.balance ?? 0) / 100).toLocaleString("en-IN")}.`}
                            </p>
                          </Callout>
                        )}
                        <DialogFooter>
                          <Button
                            type="submit"
                            className="w-full"
                            disabled={
                              extensionMutation.isPending ||
                              hospitalMeQuery.isLoading ||
                              !extensionAddedDays ||
                              extensionAddedDays <= 0 ||
                              extensionInsufficient
                            }
                          >
                            {extensionMutation.isPending ? (
                              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Extending...</>
                            ) : (
                              <><CalendarPlus className="mr-2 h-4 w-4" /> Extend Condition</>
                            )}
                          </Button>
                        </DialogFooter>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>

                {/* Medicine Assign Dialog */}
                <Dialog open={medicineDialogOpen} onOpenChange={(open) => { setMedicineDialogOpen(open); if (!open) setSelectedConditionId(null) }}>
                  <DialogContent className="rounded-2xl sm:max-w-lg">
                    <DialogIconHeader
                      icon={Pill}
                      tone="success"
                      title="Assign Medicine"
                      description={
                        selectedConditionWindow
                          ? `Prescribe medicine within the paid window ${selectedConditionWindow.start} to ${selectedConditionWindow.end}.`
                          : "Prescribe medicine for this condition."
                      }
                    />
                    <Form {...medicineForm}>
                      <form onSubmit={medicineForm.handleSubmit(handleMedicineSubmit)} className="space-y-4">
                        <FormField control={medicineForm.control} name="medicineId" render={({ field }) => (
                          <FormItem className="relative">
                            <FormLabel>Medicine</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Search medicine..."
                                value={medicineSearch}
                                onChange={(e) => {
                                  setMedicineSearch(e.target.value)
                                  setMedicineOpen(true)
                                }}
                                onFocus={() => setMedicineOpen(true)}
                              />
                            </FormControl>
                            {medicineOpen && medicineSearch.length > 0 && (
                              <SuggestionList
                                loading={medicineQuery.isLoading}
                                items={medicineQuery.data?.data}
                                emptyText="No medicines found."
                                selectedValue={field.value}
                                renderLabel={(m: any) => (
                                  <span>
                                    <span className="font-medium text-foreground">{m.brandName}</span>{" "}
                                    <span className="text-muted-foreground">({m.genericName}) — {m.dosageStrength} {m.dosageForm}</span>
                                  </span>
                                )}
                                onSelect={(m: any) => {
                                  field.onChange(String(m.id))
                                  setMedicineSearch(m.brandName)
                                  setMedicineOpen(false)
                                }}
                              />
                            )}
                            <FormMessage />
                          </FormItem>
                        )} />
                        <div className="grid grid-cols-2 gap-4">
                          <FormField control={medicineForm.control} name="quantity" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantity</FormLabel>
                              <FormControl><Input type="number" min="1" placeholder="1" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={medicineForm.control} name="tillDate" render={({ field }) => (
                            <DatePickerField
                              field={field}
                              label="Till Date"
                              required
                              minDate={selectedConditionWindow?.start}
                              maxDate={selectedConditionWindow?.end}
                              description={
                                selectedConditionWindow
                                  ? `Must be between ${selectedConditionWindow.start} and ${selectedConditionWindow.end}.`
                                  : undefined
                              }
                            />
                          )} />
                        </div>
                        <FormField control={medicineForm.control} name="timings" render={({ field }) => {
                          const presets = [
                            { label: "Morning (08:00)", value: "08:00" },
                            { label: "Afternoon (14:00)", value: "14:00" },
                            { label: "Evening (20:00)", value: "20:00" },
                          ];
                          const presetValues = presets.map(p => p.value);
                          const currentTimings = field.value || [];

                          return (
                            <FormItem>
                              <FormLabel>Timings</FormLabel>
                              <div className="mb-3 mt-1 flex flex-wrap gap-2">
                                {presets.map(preset => {
                                  const isSelected = currentTimings.includes(preset.value)
                                  return (
                                    <Button
                                      key={preset.value}
                                      type="button"
                                      variant={isSelected ? "default" : "outline"}
                                      size="sm"
                                      className="rounded-full"
                                      onClick={() => {
                                        if (isSelected) {
                                          field.onChange(currentTimings.filter((t: string) => t !== preset.value))
                                        } else {
                                          field.onChange([...currentTimings, preset.value])
                                        }
                                      }}
                                    >
                                      {preset.label}
                                    </Button>
                                  )
                                })}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="rounded-full"
                                  onClick={() => {
                                    field.onChange([...currentTimings, ""])
                                  }}
                                >
                                  <Plus className="mr-1 h-4 w-4" /> Custom
                                </Button>
                              </div>
                              {currentTimings.length > 0 && (
                                <div className="space-y-2">
                                  {currentTimings.map((timing: string, index: number) => {
                                    const isPreset = presetValues.includes(timing)
                                    if (isPreset) return null;
                                    return (
                                      <div key={index} className="flex items-center gap-2">
                                        <Input
                                          value={timing}
                                          onChange={(e) => {
                                            const newTimings = [...currentTimings]
                                            newTimings[index] = e.target.value
                                            field.onChange(newTimings)
                                          }}
                                          placeholder="Enter custom timing (e.g. 10:00)"
                                          autoFocus
                                        />
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => {
                                            const newTimings = [...currentTimings]
                                            newTimings.splice(index, 1)
                                            field.onChange(newTimings)
                                          }}
                                        >
                                          <X className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    )
                                  })}
                                </div>
                              )}
                              <FormMessage />
                            </FormItem>
                          )
                        }} />
                        <DialogFooter>
                          <Button type="submit" className="w-full" disabled={assignMutation.isPending || !selectedConditionWindow}>
                            {assignMutation.isPending ? (
                              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Assigning...</>
                            ) : "Assign Medicine"}
                          </Button>
                        </DialogFooter>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>

                {/* Instructions / Invoice-notes Dialog */}
                <Dialog
                  open={recommendationDialogOpen}
                  onOpenChange={(open) => {
                    setRecommendationDialogOpen(open)
                    if (!open) setRecommendationConditionId(null)
                  }}
                >
                  <DialogContent className="rounded-2xl sm:max-w-lg">
                    <DialogIconHeader
                      icon={NotebookPen}
                      title="Patient Instructions"
                      description="These notes appear on the patient's downloadable invoice."
                    />
                    <Form {...recommendationForm}>
                      <form onSubmit={recommendationForm.handleSubmit((v) => recommendationMutation.mutate(v))} className="space-y-4">
                        <FormField control={recommendationForm.control} name="doctorRecommendation" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Do&apos;s</FormLabel>
                            <FormControl>
                              <Textarea rows={4} placeholder="e.g. Complete the full antibiotic course. Rest for 5 days." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <FormField control={recommendationForm.control} name="invoiceRecommendation" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Don&apos;ts</FormLabel>
                            <FormControl>
                              <Textarea rows={4} placeholder="e.g. Follow up after 1 week. Avoid strenuous activity." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                        <DialogFooter>
                          <Button type="submit" className="w-full" disabled={recommendationMutation.isPending}>
                            {recommendationMutation.isPending ? (
                              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                            ) : "Save Notes"}
                          </Button>
                        </DialogFooter>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>

                {conditions.length === 0 ? (
                  <EmptyState icon={Activity} title="No conditions recorded yet" description="Add a condition to start tracking this patient." />
                ) : (
                  <div className="grid gap-4">
                    {conditions.map((c: any, i: number) => (
                      <motion.div
                        key={c.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.04 }}
                      >
                        <ConditionCard
                          condition={c}
                          mobileNumber={patient.mobileNumber}
                          onExtend={() => openExtensionDialog(c)}
                          onAssignMedicine={() => {
                            setSelectedConditionId(c.id)
                            medicineForm.reset()
                            setMedicineDialogOpen(true)
                          }}
                          onInstructions={() => openRecommendationDialog(c)}
                        />
                      </motion.div>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* ────── PRESCRIBED MEDICINES TAB ────── */}
              <TabsContent value="medicines" className="mt-0 space-y-4">
                <SectionHeader
                  title="Prescribed medicines"
                  description="Medications prescribed across all active conditions, with compliance logs"
                />
                {medicinesCount === 0 ? (
                  <EmptyState icon={Pill} title="No medicines prescribed yet" description="Assign a medicine from a condition card." />
                ) : (
                  <div className="grid gap-6">
                    {conditions.map((c: any) => {
                      const meds = c.medicineAlloted || []
                      if (meds.length === 0) return null
                      return (
                        <div key={c.id} className="space-y-3">
                          <div className="flex items-center gap-2 px-1">
                            <span className="text-[13px] font-semibold text-foreground">
                              {c.disease?.name || `Disease #${c.diseaseId}`}
                            </span>
                            <StatusPill tone="neutral" dot={false}>{meds.length}</StatusPill>
                            <StatusBadge status={c.status} />
                          </div>
                          <div className="grid gap-4 md:grid-cols-2">
                            {meds.map((m: any) => (
                              <MedicineCard key={m.id} med={m} />
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </TabsContent>

              {/* ────── TRACKED PROGRESS TAB ────── */}
              <TabsContent value="progress" className="mt-0 space-y-4">
                <SectionHeader
                  title="Tracked progress"
                  description="Scheduled follow-up check-ins, patient answers and call summaries"
                />
                <ProgressCalendar conditions={conditions} />
              </TabsContent>

              {/* ────── MEDICAL HISTORY TAB ────── */}
              <TabsContent value="history" className="mt-0 space-y-4">
                <SectionHeader
                  title="Medical history"
                  description="Past and ongoing medical records"
                  action={
                    <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" className="h-9 gap-1.5 rounded-lg">
                          <Plus className="h-4 w-4" /> Add History
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="rounded-2xl sm:max-w-lg">
                        <DialogIconHeader
                          icon={FileText}
                          title="Add Medical History"
                          description="Record a new entry in the patient's medical history."
                        />
                        <Form {...historyForm}>
                          <form onSubmit={historyForm.handleSubmit((v) => historyMutation.mutate(v))} className="space-y-4">
                            <FormField control={historyForm.control} name="diseaseId" render={({ field }) => (
                              <FormItem className="relative">
                                <FormLabel>Disease</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Search disease..."
                                    value={diseaseSearch}
                                    onChange={(e) => {
                                      setDiseaseSearch(e.target.value)
                                      setDiseaseOpen(true)
                                    }}
                                    onFocus={() => setDiseaseOpen(true)}
                                  />
                                </FormControl>
                                {diseaseOpen && diseaseSearch.length > 0 && (
                                  <SuggestionList
                                    loading={diseaseQuery.isLoading}
                                    items={diseaseQuery.data?.data}
                                    emptyText="No diseases found."
                                    selectedValue={field.value}
                                    renderLabel={(d: any) => <>{d.name} ({d.type})</>}
                                    onSelect={(d: any) => {
                                      field.onChange(String(d.id))
                                      setDiseaseSearch(d.name)
                                      setDiseaseOpen(false)
                                    }}
                                  />
                                )}
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={historyForm.control} name="description" render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description</FormLabel>
                                <FormControl><Textarea placeholder="Brief description..." {...field} /></FormControl>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <div className="grid grid-cols-2 gap-4">
                              <FormField control={historyForm.control} name="startDate" render={({ field }) => (
                                <DatePickerField field={field} label="Start Date" />
                              )} />
                              <FormField control={historyForm.control} name="endDate" render={({ field }) => (
                                <DatePickerField field={field} label="End Date" />
                              )} />
                            </div>
                            <DialogFooter>
                              <Button type="submit" className="w-full" disabled={historyMutation.isPending}>
                                {historyMutation.isPending ? (
                                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                                ) : "Save History"}
                              </Button>
                            </DialogFooter>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                  }
                />

                {medicalHistory.length === 0 ? (
                  <EmptyState icon={FileText} title="No medical history records yet" />
                ) : (
                  <HistoryTimeline items={medicalHistory} />
                )}
              </TabsContent>
            </Tabs>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-1 flex-col justify-center"
          >
            <EmptyState
              icon={AlertCircle}
              title="No patient data available"
              action={<Button variant="outline" onClick={handleBack}>Back to search</Button>}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </PageContainer>
  )
}
