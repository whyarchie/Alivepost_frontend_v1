"use client"

import { useState, useEffect, Suspense } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { motion, AnimatePresence } from "framer-motion"
import { format } from "date-fns"
import {
    Phone, Search, ArrowLeft, Plus, Trash2, Loader2, Send, AlertCircle, X,
    Stethoscope, CalendarClock, ListChecks, CalendarRange, Info, UserSearch,
    MessageSquareText, Repeat, ClipboardList,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { searchPatientByMobile, createPatientProgress } from "@/lib/api"
import {
    addUtcCalendarDays,
    clampDateToPaidWindow,
    getPaidConditionWindow,
    utcCalendarDaysBetween,
} from "@/lib/condition-window"
import { cn } from "@/lib/utils"
import {
    PageContainer, PageHeader, Panel, EmptyState, SkeletonRows, InitialsAvatar, StatusPill, toneForStatus,
} from "@/components/dashboard/kit"
import {
    fieldInput, fieldSelect, IconField, SummaryRow, CheckItem, FormActionBar, StepBadge,
} from "@/components/dashboard/forms/form-kit"



interface Option {
    id: string
    text: string
    image?: string
}

type QuestionType = "TEXT" | "MULTIPLE_CHOICE"

interface Question {
    id: string
    question: string
    isText: boolean
    image?: string
    options?: Option[]
}

export default function CreateProgressPage() {
    return (
        <Suspense fallback={<PageContainer><SkeletonRows rows={6} /></PageContainer>}>
            <CreateProgressContent />
        </Suspense>
    )
}

function CreateProgressContent() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const initialMobile = searchParams.get("mobile") || ""
    const initialConditionId = searchParams.get("conditionId") || ""

    const queryClient = useQueryClient()

    // Steps state
    const [mobileNumber, setMobileNumber] = useState(initialMobile)
    const [activeMobileSearch, setActiveMobileSearch] = useState<string | null>(initialMobile || null)
    const [selectedConditionId, setSelectedConditionId] = useState<string>(initialConditionId)

    // Tracking config state
    const [startDate, setStartDate] = useState<string>(format(new Date(), "yyyy-MM-dd"))
    const [frequency, setFrequency] = useState<string>("1")
    const [occurrences, setOccurrences] = useState<string>("5")

    // Derived end-date (startDate + freq*(occ-1) days). Stored as a controlled string
    // so the user can also pick an end date and we back-calculate occurrences.
    const computedEndDate = (() => {
        const freq = Number(frequency)
        const occ = Number(occurrences)
        if (!startDate || !Number.isInteger(freq) || freq <= 0 || !Number.isInteger(occ) || occ <= 0) return ""
        return addUtcCalendarDays(startDate, freq * (occ - 1)) ?? ""
    })()

    const handleEndDateChange = (val: string) => {
        if (!val || !startDate) return
        const freq = Number(frequency)
        if (!Number.isInteger(freq) || freq <= 0) return
        if (paidWindow && (val < paidWindow.start || val > paidWindow.end)) {
            toast.error("End date is outside the paid condition window", {
                description: `Choose a date from ${paidWindow.start} through ${paidWindow.end}, or extend the condition first.`,
            })
            return
        }
        const diffDays = utcCalendarDaysBetween(startDate, val)
        if (diffDays === null || diffDays < 0) return
        const newOcc = Math.floor(diffDays / freq) + 1
        setOccurrences(String(Math.min(1000, Math.max(1, newOcc))))
    }

    // Questions builder state
    const [questions, setQuestions] = useState<Question[]>([])

    // Queries
    const patientQuery = useQuery({
        queryKey: ["patient-search-mobile", activeMobileSearch],
        queryFn: () => searchPatientByMobile(activeMobileSearch!),
        enabled: activeMobileSearch !== null,
    })

    const patient = patientQuery.data?.data
    const conditions = patient?.conditions || []
    const selectedCondition = conditions.find(
        (condition: any) => String(condition.id) === selectedConditionId,
    )
    const paidWindow = getPaidConditionWindow(selectedCondition)
    const paidStartDate = paidWindow?.start
    const paidEndDate = paidWindow?.end

    useEffect(() => {
        if (!paidStartDate || !paidEndDate) return
        setStartDate((current) => clampDateToPaidWindow(current, {
            start: paidStartDate,
            end: paidEndDate,
        }))
    }, [paidStartDate, paidEndDate])

    useEffect(() => {
        if (!paidEndDate || !startDate) return

        const freq = Number(frequency)
        const availableDays = utcCalendarDaysBetween(startDate, paidEndDate)
        if (!Number.isInteger(freq) || freq <= 0 || availableDays === null || availableDays < 0) {
            return
        }

        const maximumOccurrences = Math.min(
            1000,
            Math.floor(availableDays / freq) + 1,
        )
        setOccurrences((current) => {
            const parsed = Number(current)
            return !Number.isInteger(parsed) || parsed <= 0 || parsed > maximumOccurrences
                ? String(maximumOccurrences)
                : current
        })
    }, [paidEndDate, startDate, frequency])

    const scheduleOutsidePaidWindow = Boolean(
        paidWindow && (
            !computedEndDate ||
            startDate < paidWindow.start ||
            startDate > paidWindow.end ||
            computedEndDate > paidWindow.end
        ),
    )

    // Watch for patient changes, and if we have initialConditionId set it
    useEffect(() => {
        if (patientQuery.data?.data) {
            if (initialConditionId && !selectedConditionId) {
                setSelectedConditionId(initialConditionId)
            }
        }
    }, [patientQuery.data, initialConditionId, selectedConditionId])

    const progressMutation = useMutation({
        mutationFn: async () => {
            // Map the questions configuration to match backend schema
            const mappedQuestions = questions.map(q => ({
                question: q.question,
                isText: q.isText,
                image: q.image,
                options: !q.isText ? q.options?.map(o => ({ text: o.text, image: o.image })) : undefined
            }))

            return createPatientProgress({
                patientConditionId: parseInt(selectedConditionId),
                frequency: Number(frequency),
                totalOccurrences: Number(occurrences),
                questions: mappedQuestions,
                startDate: new Date(`${startDate}T00:00:00.000Z`).toISOString(),
            })
        },
        onSuccess: () => {
            toast.success("Progress tracking scheduled successfully")
            const patientMobile = patientQuery.data?.data?.mobileNumber || activeMobileSearch || mobileNumber
            queryClient.invalidateQueries({ queryKey: ["patient-search-mobile", patientMobile] })
            router.push(`/dashboard/patients?mobile=${encodeURIComponent(patientMobile)}`)
        },
        onError: (error: Error) => {
            toast.error("Failed to setup progress tracking", { description: error.message })
        }
    })

    // Handlers
    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault()
        if (mobileNumber.length >= 10) {
            setActiveMobileSearch(mobileNumber)
        } else {
            toast.error("Enter a valid mobile number")
        }
    }

    const addQuestion = () => {
        setQuestions([
            ...questions,
            {
                id: crypto.randomUUID(),
                isText: true,
                question: "",
            }
        ])
    }

    const removeQuestion = (id: string) => {
        setQuestions(questions.filter(q => q.id !== id))
    }

    const updateQuestion = (id: string, updates: Partial<Question>) => {
        setQuestions(questions.map(q => {
            if (q.id === id) {
                // If switching from text to multiple choice, ensure options exist
                if (updates.isText === false && !q.options) {
                    return { ...q, ...updates, options: [{ id: crypto.randomUUID(), text: "Option 1" }, { id: crypto.randomUUID(), text: "Option 2" }] }
                }
                // If switching to text, clear options
                if (updates.isText === true) {
                    return { ...q, ...updates, options: undefined }
                }
                return { ...q, ...updates }
            }
            return q
        }))
    }

    const addOption = (questionId: string) => {
        setQuestions(questions.map(q => {
            if (q.id === questionId && q.options) {
                return {
                    ...q,
                    options: [...q.options, { id: crypto.randomUUID(), text: `Option ${q.options.length + 1}` }]
                }
            }
            return q
        }))
    }

    const updateOption = (questionId: string, optionId: string, text: string) => {
        setQuestions(questions.map(q => {
            if (q.id === questionId && q.options) {
                return {
                    ...q,
                    options: q.options.map(o => o.id === optionId ? { ...o, text } : o)
                }
            }
            return q
        }))
    }

    const removeOption = (questionId: string, optionId: string) => {
        setQuestions(questions.map(q => {
            if (q.id === questionId && q.options) {
                return {
                    ...q,
                    options: q.options.filter(o => o.id !== optionId)
                }
            }
            return q
        }))
    }

    const handleSubmit = () => {
        // Basic validation
        if (!selectedConditionId) {
            toast.error("Please select a patient condition")
            return
        }
        const parsedFrequency = Number(frequency)
        const parsedOccurrences = Number(occurrences)
        if (
            !startDate ||
            !Number.isInteger(parsedFrequency) ||
            parsedFrequency <= 0 ||
            !Number.isInteger(parsedOccurrences) ||
            parsedOccurrences <= 0 ||
            parsedOccurrences > 1000
        ) {
            toast.error("Please fill valid tracking settings")
            return
        }
        if (!paidWindow) {
            toast.error("The selected condition does not have a valid paid date window")
            return
        }
        if (scheduleOutsidePaidWindow) {
            toast.error("Progress schedule exceeds the paid condition window", {
                description: `Schedule within ${paidWindow.start} to ${paidWindow.end}, or extend the condition first.`,
            })
            return
        }
        if (questions.length === 0) {
            toast.error("Please add at least one question")
            return
        }

        for (let q of questions) {
            if (!q.question.trim()) {
                toast.error("All questions must have a prompt text")
                return
            }
            if (!q.isText && (!q.options || q.options.length < 2)) {
                toast.error("Multiple choice questions must have at least 2 options")
                return
            }
        }

        progressMutation.mutate()
    }

    // Plain-English recap so staff can see the exact schedule they're building
    // instead of decoding "frequency/occurrences".
    const scheduleRecap = (() => {
        const freq = Number(frequency)
        const occ = Number(occurrences)
        if (!startDate || !Number.isInteger(freq) || freq <= 0 || !Number.isInteger(occ) || occ <= 0) {
            return null
        }
        const start = new Date(`${startDate}T00:00:00.000Z`)
        if (isNaN(start.getTime())) return null
        const lastDateKey = addUtcCalendarDays(startDate, freq * (occ - 1))
        if (!lastDateKey) return null
        const last = new Date(`${lastDateKey}T00:00:00.000Z`)
        return {
            occ,
            countPhrase: `${occ} check-in${occ > 1 ? "s" : ""}`,
            everyPhrase: freq === 1 ? "one per day" : `one every ${freq} days`,
            cadence: freq === 1 ? "Daily" : `Every ${freq} days`,
            first: format(start, "d MMM yyyy"),
            last: format(last, "d MMM yyyy"),
        }
    })()

    const questionsComplete =
        questions.length > 0 &&
        questions.every(q => q.question.trim() && (q.isText || (q.options && q.options.length >= 2)))
    const conditionLabel = selectedCondition?.disease?.name as string | undefined
    const submitDisabled = progressMutation.isPending || !paidWindow || scheduleOutsidePaidWindow
    const optionLetter = (i: number) => String.fromCharCode(65 + (i % 26))

    return (
        <PageContainer className={cn(patient && activeMobileSearch && "pb-0 md:pb-0")}>
            <PageHeader
                eyebrow="Clinical setup"
                title="Progress builder"
                description="Schedule follow-up check-ins for a patient's condition and design the questionnaire they answer each time."
                actions={activeMobileSearch ? (
                    <Button variant="outline" onClick={() => setActiveMobileSearch(null)} className="h-10 rounded-xl gap-1.5 bg-white">
                        <ArrowLeft className="h-4 w-4" /> Change patient
                    </Button>
                ) : undefined}
            />

            <AnimatePresence mode="wait">
                {!activeMobileSearch ? (
                    <motion.div
                        key="search"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        className="flex flex-1 justify-center pt-2 md:pt-10"
                    >
                        <div className="w-full max-w-lg">
                            <Panel>
                                <div className="flex flex-col items-center text-center">
                                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blue/10 text-brand-blue">
                                        <UserSearch className="h-6 w-6" />
                                    </span>
                                    <h2 className="font-display mt-4 text-xl font-semibold tracking-[-0.02em] text-foreground">Find the patient</h2>
                                    <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                                        Enter the patient&apos;s mobile number to pull up their active conditions.
                                    </p>
                                </div>
                                <form onSubmit={handleSearch} className="mt-6 space-y-3">
                                    <div className="space-y-2">
                                        <Label htmlFor="pb-mobile">Mobile number</Label>
                                        <IconField icon={Phone}>
                                            <Input
                                                id="pb-mobile"
                                                placeholder="9876543210"
                                                inputMode="tel"
                                                autoComplete="off"
                                                className={cn(fieldInput, "pl-10 tabular-nums")}
                                                value={mobileNumber}
                                                onChange={(e) => setMobileNumber(e.target.value)}
                                            />
                                        </IconField>
                                    </div>
                                    <Button type="submit" className="h-11 w-full rounded-xl text-[15px] font-semibold">
                                        <Search className="h-4 w-4" /> Start form builder
                                    </Button>
                                </form>
                            </Panel>

                            <ol className="mt-6 grid grid-cols-3 gap-3 text-center">
                                {[
                                    { icon: Stethoscope, label: "Pick a condition" },
                                    { icon: CalendarClock, label: "Set the schedule" },
                                    { icon: ListChecks, label: "Write questions" },
                                ].map((s, i) => (
                                    <li key={s.label} className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-white/60 px-2 py-4">
                                        <s.icon className="h-4 w-4 text-brand-blue" />
                                        <span className="text-xs font-medium text-muted-foreground">
                                            <span className="text-foreground">{i + 1}.</span> {s.label}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </motion.div>
                ) : patientQuery.isLoading ? (
                    <motion.div key="loading" className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                        <Panel><SkeletonRows rows={4} /></Panel>
                        <Panel className="hidden lg:flex"><SkeletonRows rows={4} /></Panel>
                    </motion.div>
                ) : patientQuery.isError ? (
                    <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <EmptyState
                            icon={AlertCircle}
                            title="Patient not found"
                            description={<>No patient is registered with <span className="font-medium text-foreground tabular-nums">{activeMobileSearch}</span>. Check the number or enroll them first.</>}
                            className="bg-white py-16"
                            action={
                                <div className="flex flex-wrap justify-center gap-2">
                                    <Button variant="outline" className="h-10 rounded-xl bg-white" onClick={() => setActiveMobileSearch(null)}>
                                        <ArrowLeft className="h-4 w-4" /> Back to search
                                    </Button>
                                    <Button asChild className="h-10 rounded-xl">
                                        <Link href="/dashboard/create-patient">Enroll patient</Link>
                                    </Button>
                                </div>
                            }
                        />
                    </motion.div>
                ) : patient ? (
                    <motion.div
                        key="builder"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col gap-6"
                    >
                        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                            <div className="flex min-w-0 flex-col gap-6">
                                {/* 1 — Patient & condition */}
                                <Panel
                                    icon={Stethoscope}
                                    title={<span className="flex items-center gap-2">Patient &amp; condition</span>}
                                    description="Check-ins are attached to one of the patient's conditions."
                                    action={<StepBadge n={1} done={!!selectedConditionId} />}
                                >
                                    <div className="flex items-center gap-3 rounded-xl bg-brand-mist p-3 ring-1 ring-border">
                                        <InitialsAvatar name={patient.name} className="h-11 w-11 text-sm" />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold text-foreground">{patient.name}</p>
                                            <p className="truncate text-[13px] text-muted-foreground tabular-nums">
                                                {patient.mobileNumber} <span className="text-slate-300">·</span> ID {patient.id}
                                            </p>
                                        </div>
                                        <StatusPill tone="neutral" dot={false} className="hidden sm:inline-flex">
                                            {conditions.length} condition{conditions.length === 1 ? "" : "s"}
                                        </StatusPill>
                                    </div>

                                    <div className="mt-5 space-y-2">
                                        <Label>Target condition</Label>
                                        <Select value={selectedConditionId} onValueChange={setSelectedConditionId}>
                                            <SelectTrigger className={fieldSelect}>
                                                <SelectValue placeholder="Select patient condition..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {conditions.length === 0 && <SelectItem value="none" disabled>No active conditions found</SelectItem>}
                                                {conditions.map((c: any) => (
                                                    <SelectItem key={c.id} value={String(c.id)}>
                                                        {c.disease?.name} · paid through {getPaidConditionWindow(c)?.end ?? "unknown"} · {c.status}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {conditions.length === 0 ? (
                                            <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-800">
                                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                                <span>
                                                    This patient has no conditions yet.{" "}
                                                    <Link href={`/dashboard/patients?mobile=${encodeURIComponent(patient.mobileNumber)}`} className="font-medium underline underline-offset-2">
                                                        Add one from their profile
                                                    </Link>{" "}first.
                                                </span>
                                            </p>
                                        ) : (
                                            <p className="text-[13px] text-muted-foreground">
                                                The schedule must fit inside the condition&apos;s paid window.
                                            </p>
                                        )}
                                    </div>
                                </Panel>

                                {/* 2 — Schedule */}
                                <Panel
                                    icon={CalendarClock}
                                    title="Check-in schedule"
                                    description="When and how often the patient is contacted. Pick an end date to work out the number of check-ins."
                                    action={<StepBadge n={2} done={!!paidWindow && !scheduleOutsidePaidWindow} />}
                                >
                                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                                        <div className="space-y-2">
                                            <Label>Start date</Label>
                                            <Input
                                                type="date"
                                                value={startDate}
                                                min={paidWindow?.start}
                                                max={paidWindow?.end}
                                                onChange={e => setStartDate(e.target.value)}
                                                disabled={!paidWindow}
                                                className={cn(fieldInput, "block")}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>End date</Label>
                                            <Input
                                                type="date"
                                                value={computedEndDate}
                                                min={startDate}
                                                max={paidWindow?.end}
                                                onChange={e => handleEndDateChange(e.target.value)}
                                                disabled={!paidWindow}
                                                className={cn(fieldInput, "block")}
                                            />
                                        </div>
                                        <div className="col-span-2 space-y-2 sm:col-span-1">
                                            <Label>Repeat every</Label>
                                            <div className="relative">
                                                <Input type="number" min="1" step="1" value={frequency} onChange={e => setFrequency(e.target.value)} className={cn(fieldInput, "pr-14 tabular-nums")} />
                                                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">days</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-4 space-y-2.5">
                                        {!paidWindow && (
                                            <p className="flex items-start gap-2 rounded-xl border border-border bg-brand-mist px-3 py-2.5 text-[13px] text-muted-foreground">
                                                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                                Select a condition above to unlock the dates.
                                            </p>
                                        )}
                                        {scheduleRecap && (
                                            <p className="flex items-start gap-2 rounded-xl border border-brand-blue/15 bg-brand-blue/[0.05] px-3 py-2.5 text-sm text-slate-600">
                                                <Repeat className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                                                <span>
                                                    <span className="font-semibold text-foreground">{scheduleRecap.countPhrase}</span>
                                                    {" — "}{scheduleRecap.everyPhrase} — starting {scheduleRecap.first}
                                                    {scheduleRecap.occ > 1 ? `, last on ${scheduleRecap.last}` : ""}.
                                                </span>
                                            </p>
                                        )}
                                        {paidWindow && (
                                            <p className="flex items-start gap-2 rounded-xl border border-border bg-brand-mist px-3 py-2.5 text-[13px] text-muted-foreground">
                                                <CalendarRange className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                                <span>
                                                    Paid condition window: <span className="font-medium text-foreground tabular-nums">{paidWindow.start} to {paidWindow.end}</span>.
                                                    {" "}To schedule later check-ins, extend the condition from the patient profile first.
                                                </span>
                                            </p>
                                        )}
                                        {scheduleOutsidePaidWindow && (
                                            <p className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">
                                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                                This schedule exceeds the paid condition end date. Reduce the schedule or extend the condition.
                                            </p>
                                        )}
                                    </div>
                                </Panel>

                                {/* 3 — Questionnaire */}
                                <Panel
                                    icon={ListChecks}
                                    title="Questionnaire"
                                    description="The questions the patient answers at every check-in."
                                    action={<StepBadge n={3} done={questionsComplete} />}
                                >
                                    {questions.length === 0 ? (
                                        <EmptyState
                                            icon={MessageSquareText}
                                            title="No questions yet"
                                            description="Add free-text or multiple-choice questions, e.g. “How is your pain today?”"
                                            className="py-10"
                                            action={
                                                <Button type="button" onClick={addQuestion} className="h-10 rounded-xl">
                                                    <Plus className="h-4 w-4" /> Add first question
                                                </Button>
                                            }
                                        />
                                    ) : (
                                        <div className="space-y-4">
                                            <AnimatePresence initial={false}>
                                                {questions.map((q, index) => {
                                                    const missingText = !q.question.trim()
                                                    const fewOptions = !q.isText && (!q.options || q.options.length < 2)
                                                    return (
                                                        <motion.div
                                                            key={q.id}
                                                            layout
                                                            initial={{ opacity: 0, y: 8 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, scale: 0.98 }}
                                                            transition={{ duration: 0.18 }}
                                                            className="rounded-2xl border border-border bg-white p-4 shadow-[0_1px_2px_rgba(10,22,48,0.04)] md:p-5"
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-brand-navy px-1.5 text-xs font-semibold text-white tabular-nums">
                                                                    Q{index + 1}
                                                                </span>
                                                                <span className="text-sm font-medium text-muted-foreground">
                                                                    {q.isText ? "Text answer" : `Multiple choice · ${q.options?.length ?? 0} options`}
                                                                </span>
                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    aria-label={`Remove question ${index + 1}`}
                                                                    className="ml-auto h-9 w-9 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                                                                    onClick={() => removeQuestion(q.id)}
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </div>

                                                            <div className="mt-4 flex flex-col gap-4 md:flex-row">
                                                                <div className="flex-1 space-y-2">
                                                                    <Label>Question text</Label>
                                                                    <Input
                                                                        placeholder="e.g. Rate your pain from 1-10"
                                                                        value={q.question}
                                                                        onChange={e => updateQuestion(q.id, { question: e.target.value })}
                                                                        className={fieldInput}
                                                                    />
                                                                </div>
                                                                <div className="w-full shrink-0 space-y-2 md:w-52">
                                                                    <Label>Answer type</Label>
                                                                    <Select
                                                                        value={q.isText ? "TEXT" : "MULTIPLE_CHOICE"}
                                                                        onValueChange={(val: QuestionType) => updateQuestion(q.id, { isText: val === "TEXT" })}
                                                                    >
                                                                        <SelectTrigger className={fieldSelect}>
                                                                            <SelectValue />
                                                                        </SelectTrigger>
                                                                        <SelectContent>
                                                                            <SelectItem value="TEXT">Short/Long Text</SelectItem>
                                                                            <SelectItem value="MULTIPLE_CHOICE">Multiple Choice</SelectItem>
                                                                        </SelectContent>
                                                                    </Select>
                                                                </div>
                                                            </div>

                                                            {/* Options builder for MULTIPLE_CHOICE */}
                                                            {!q.isText && q.options && (
                                                                <div className="mt-4 rounded-xl bg-brand-mist p-3 ring-1 ring-border md:p-4">
                                                                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Answer options</p>
                                                                    <div className="mt-3 space-y-2">
                                                                        {q.options.map((opt, optIndex) => (
                                                                            <div key={opt.id} className="flex items-center gap-2">
                                                                                <span className="flex h-10 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-semibold text-muted-foreground ring-1 ring-border">
                                                                                    {optionLetter(optIndex)}
                                                                                </span>
                                                                                <Input
                                                                                    placeholder="Option text..."
                                                                                    value={opt.text}
                                                                                    onChange={e => updateOption(q.id, opt.id, e.target.value)}
                                                                                    className={cn(fieldInput, "h-10 flex-1")}
                                                                                />
                                                                                <Button
                                                                                    type="button"
                                                                                    variant="ghost"
                                                                                    size="icon"
                                                                                    aria-label={`Remove option ${optionLetter(optIndex)}`}
                                                                                    className="h-10 w-10 shrink-0 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                                                                                    onClick={() => removeOption(q.id, opt.id)}
                                                                                >
                                                                                    <X className="h-4 w-4" />
                                                                                </Button>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                    <Button type="button" variant="ghost" size="sm" onClick={() => addOption(q.id)} className="mt-2 h-9 gap-1.5 rounded-lg text-brand-blue hover:bg-brand-blue/10 hover:text-brand-blue">
                                                                        <Plus className="h-4 w-4" /> Add option
                                                                    </Button>
                                                                </div>
                                                            )}

                                                            {(missingText || fewOptions) && (
                                                                <p className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-amber-700">
                                                                    <AlertCircle className="h-3.5 w-3.5" />
                                                                    {missingText ? "Add the question text." : "Multiple choice needs at least 2 options."}
                                                                </p>
                                                            )}
                                                        </motion.div>
                                                    )
                                                })}
                                            </AnimatePresence>

                                            <button
                                                type="button"
                                                onClick={addQuestion}
                                                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 text-sm font-medium text-slate-600 transition-colors outline-none hover:border-brand-blue hover:bg-brand-blue/[0.04] hover:text-brand-blue focus-visible:ring-[3px] focus-visible:ring-ring/40"
                                            >
                                                <Plus className="h-4 w-4" /> Add another question
                                            </button>
                                        </div>
                                    )}
                                </Panel>
                            </div>

                            {/* ── Summary ── */}
                            <aside className="hidden lg:sticky lg:top-20 lg:flex lg:flex-col lg:gap-4">
                                <Panel icon={ClipboardList} title="Summary" description="What will be scheduled.">
                                    <dl className="divide-y divide-border">
                                        <SummaryRow label="Patient" value={<span className="block truncate">{patient.name}</span>} />
                                        <SummaryRow
                                            label="Condition"
                                            value={conditionLabel ? (
                                                <span className="inline-flex items-center gap-2">
                                                    {conditionLabel}
                                                    {selectedCondition?.status && (
                                                        <StatusPill tone={toneForStatus(selectedCondition.status)} className="capitalize">
                                                            {String(selectedCondition.status).toLowerCase()}
                                                        </StatusPill>
                                                    )}
                                                </span>
                                            ) : "Not selected"}
                                            muted={!conditionLabel}
                                        />
                                        <SummaryRow label="Check-ins" value={scheduleRecap ? scheduleRecap.occ : "—"} muted={!scheduleRecap} />
                                        <SummaryRow label="Cadence" value={scheduleRecap?.cadence ?? "—"} muted={!scheduleRecap} />
                                        <SummaryRow label="First" value={scheduleRecap?.first ?? "—"} muted={!scheduleRecap} />
                                        <SummaryRow label="Last" value={scheduleRecap?.last ?? "—"} muted={!scheduleRecap} />
                                        <SummaryRow label="Questions" value={questions.length} muted={questions.length === 0} />
                                    </dl>
                                </Panel>
                                <Panel>
                                    <p className="text-sm font-semibold text-foreground">Ready to schedule</p>
                                    <ul className="mt-3 space-y-2.5">
                                        <CheckItem ok={!!selectedConditionId}>Condition selected</CheckItem>
                                        <CheckItem ok={!!paidWindow && !scheduleOutsidePaidWindow}>Schedule fits the paid window</CheckItem>
                                        <CheckItem ok={questions.length > 0}>At least one question</CheckItem>
                                        <CheckItem ok={questionsComplete}>Every question is complete</CheckItem>
                                    </ul>
                                </Panel>
                            </aside>
                        </div>

                        <FormActionBar
                            hint={
                                <span className="tabular-nums">
                                    {scheduleRecap ? scheduleRecap.countPhrase : "No schedule yet"} · {questions.length} question{questions.length === 1 ? "" : "s"}
                                </span>
                            }
                        >
                            <Button type="button" variant="outline" onClick={() => setActiveMobileSearch(null)} className="h-11 rounded-xl px-5">
                                Cancel
                            </Button>
                            <Button type="button" onClick={handleSubmit} className="h-11 rounded-xl px-6 font-semibold shadow-sm" disabled={submitDisabled}>
                                {progressMutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Scheduling...</> : <><Send className="h-4 w-4" /> Schedule check-ins</>}
                            </Button>
                        </FormActionBar>
                    </motion.div>
                ) : null}
            </AnimatePresence>
        </PageContainer>
    )
}
