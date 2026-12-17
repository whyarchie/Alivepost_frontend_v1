"use client"

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Building2,
  HeartPulse,
  Info,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
  Wind,
  X,
} from "lucide-react"

import {
  DoctorResultCard,
  formatMatchPercent,
  HospitalResultCard,
} from "@/components/discover/discover-cards"
import { EASE, Eyebrow, LandingMotion } from "@/components/landing/primitives"
import { Navigation } from "@/components/navigation"
import {
  searchDiscoverStream,
  type DiscoverSearchData,
  type DiscoverSearchType,
} from "@/lib/api"

type AssistantSubTab = "OVERVIEW" | "HOSPITALS" | "DOCTORS" | "STORIES"

interface ChatTurn {
  id: string
  query: string
  type: DiscoverSearchType
  city: string
  status: "loading" | "done" | "error"
  /** Summary text streamed incrementally before the full data arrives. */
  streamingSummary?: string
  data?: DiscoverSearchData
  errorMessage?: string
}

const PROMPT_STARTERS = [
  {
    title: "Type 2 diabetes & foot tingling",
    subtitle: "Delhi · Endocrinology & recovery stories",
    icon: Activity,
    query:
      "My father has uncontrolled blood sugar (HbA1c over 9), fatigue, and tingling in his feet. Which hospital and doctor in Delhi have reversed similar cases?",
    city: "Delhi",
    type: "ALL" as DiscoverSearchType,
  },
  {
    title: "Midnight asthma & dust wheezing",
    subtitle: "Pulmonology & inhaler control",
    icon: Wind,
    query:
      "Recurring midnight wheezing, chest tightness, and dust triggers needing frequent rescue inhaler use.",
    city: "",
    type: "ALL" as DiscoverSearchType,
  },
  {
    title: "Dengue fever & falling platelets",
    subtitle: "Gurugram · Acute monitoring",
    icon: HeartPulse,
    query:
      "High fever, severe joint pain, and falling platelet counts needing close hospital monitoring.",
    city: "Gurugram",
    type: "ALL" as DiscoverSearchType,
  },
  {
    title: "Resistant high blood pressure",
    subtitle: "Delhi · Specialist doctors",
    icon: Stethoscope,
    query:
      "Stubbornly high blood pressure around 170/105 with morning headaches needing structured hypertension care.",
    city: "Delhi",
    type: "DOCTORS" as DiscoverSearchType,
  },
]

const TYPE_OPTIONS: Array<{ label: string; value: DiscoverSearchType }> = [
  { label: "All", value: "ALL" },
  { label: "Hospitals", value: "HOSPITALS" },
  { label: "Doctors", value: "DOCTORS" },
]

const THINKING_STEPS = [
  "Analyzing your symptoms and care requirements",
  "Searching verified patient recovery stories",
  "Checking live hospital outcomes and specialists",
]

function AssistantMark({ spinning = false }: { spinning?: boolean }) {
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#0496FD]/25 bg-white text-[#0B2E6B] shadow-2xs">
      {spinning ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0496FD]" />
      ) : (
        <HeartPulse className="h-3.5 w-3.5 text-[#0496FD]" />
      )}
    </div>
  )
}

function ThinkingBubble() {
  const [stepIdx, setStepIdx] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % THINKING_STEPS.length)
    }, 1500)
    return () => window.clearInterval(id)
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.25, ease: EASE }}
      className="flex min-w-0 items-start gap-3.5"
    >
      <AssistantMark spinning />
      <div className="min-w-0 flex-1 space-y-3 pt-1">
        <AnimatePresence mode="wait">
          <motion.p
            key={stepIdx}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="text-sm font-medium text-slate-600"
          >
            {THINKING_STEPS[stepIdx]}...
          </motion.p>
        </AnimatePresence>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-[#0B2E6B]/10 bg-white"
            />
          ))}
        </div>
      </div>
    </motion.div>
  )
}

function AssistantTurn({
  turn,
  onFollowUp,
}: {
  turn: ChatTurn
  onFollowUp: (query: string) => void
}) {
  const [tab, setTab] = useState<AssistantSubTab>("OVERVIEW")

  if (turn.status === "loading") {
    // While the summary streams in, show it live instead of the placeholder.
    if (turn.streamingSummary) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex min-w-0 items-start gap-3.5"
        >
          <AssistantMark spinning />
          <div className="min-w-0 flex-1 space-y-3 pt-0.5">
            <p className="text-[15px] leading-relaxed text-[#0A1630]">
              {turn.streamingSummary}
              <span className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-[#0496FD] align-middle" />
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-[#0B2E6B]/10 bg-white"
                />
              ))}
            </div>
          </div>
        </motion.div>
      )
    }
    return <ThinkingBubble />
  }

  if (turn.status === "error") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex min-w-0 items-start gap-3.5"
      >
        <AssistantMark />
        <div className="min-w-0 flex-1 rounded-2xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
          <p className="font-medium">Unable to complete that search</p>
          <p className="mt-0.5 text-xs text-red-700">
            {turn.errorMessage || "Please try again in a moment."}
          </p>
        </div>
      </motion.div>
    )
  }

  const data = turn.data
  if (!data) return null

  const hasAnyMatches =
    data.recommendedHospitals.length > 0 ||
    data.recommendedDoctors.length > 0 ||
    data.matchedStories.length > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="flex min-w-0 items-start gap-3.5"
    >
      <AssistantMark />

      <div className="min-w-0 flex-1 space-y-5 overflow-hidden pt-0.5">
        {data.isUrgent && data.emergencyGuidance && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="text-sm font-semibold">
                Urgent Medical Attention Recommended
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-red-800">
                {data.emergencyGuidance}
              </p>
            </div>
          </div>
        )}

        {data.isOffTopic ? (
          <div className="rounded-2xl border border-[#0B2E6B]/10 bg-white p-5 shadow-2xs">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#0B2E6B]" />
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold text-[#0A1630]">
                    Healthcare Discovery Only
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {data.summary}
                  </p>
                </div>
                {data.suggestedFollowUps.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {data.suggestedFollowUps.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => onFollowUp(prompt)}
                        className="rounded-full border border-[#0496FD]/20 bg-[#0496FD]/5 px-3 py-1 text-xs font-medium text-[#0B2E6B] transition-colors hover:border-[#0496FD]/40 hover:bg-[#0496FD]/10"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Editorial answer text directly on canvas */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0496FD]/20 bg-[#0496FD]/5 px-2.5 py-0.5 font-medium text-[#0B2E6B]">
                  <HeartPulse className="h-3 w-3 text-[#0496FD]" />
                  {data.usedAi ? "Clinical Match" : "Care Match"}
                </span>
                {data.city && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#0B2E6B]/10 bg-white px-2.5 py-0.5 font-medium text-slate-600">
                    <MapPin className="h-3 w-3 text-[#7CC242]" />
                    {data.city}
                  </span>
                )}
              </div>

              <p className="text-[15px] leading-relaxed text-[#0A1630]">
                {data.summary}
              </p>

              {/* Clean underline tabs */}
              {hasAnyMatches && (
                <div className="flex flex-wrap items-center gap-1 border-b border-[#0B2E6B]/10 pt-1">
                  {(
                    [
                      { key: "OVERVIEW", label: "All" },
                      {
                        key: "HOSPITALS",
                        label: `Hospitals (${data.recommendedHospitals.length})`,
                      },
                      {
                        key: "DOCTORS",
                        label: `Doctors (${data.recommendedDoctors.length})`,
                      },
                      {
                        key: "STORIES",
                        label: `Stories (${data.matchedStories.length})`,
                      },
                    ] as Array<{ key: AssistantSubTab; label: string }>
                  ).map((item) => {
                    const active = tab === item.key
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setTab(item.key)}
                        className={`relative px-3 py-2 text-xs font-medium transition-colors ${
                          active
                            ? "text-[#0B2E6B]"
                            : "text-slate-500 hover:text-[#0A1630]"
                        }`}
                      >
                        {item.label}
                        {active && (
                          <motion.span
                            layoutId={`turn-tab-${turn.id}`}
                            transition={{
                              type: "spring",
                              stiffness: 450,
                              damping: 34,
                            }}
                            className="absolute inset-x-1 -bottom-px h-[2px] rounded-full bg-gradient-to-r from-[#0496FD] to-[#7CC242]"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Hospitals Grid */}
            {(tab === "OVERVIEW" || tab === "HOSPITALS") &&
              data.recommendedHospitals.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0B2E6B]/70">
                    <Building2 className="h-3.5 w-3.5 text-[#0496FD]" />
                    Hospitals
                  </div>
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {data.recommendedHospitals.map((hospital, idx) => (
                      <HospitalResultCard
                        key={hospital.id}
                        hospital={hospital}
                        index={idx}
                      />
                    ))}
                  </div>
                </div>
              )}

            {/* Doctors Grid */}
            {(tab === "OVERVIEW" || tab === "DOCTORS") &&
              data.recommendedDoctors.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0B2E6B]/70">
                    <Stethoscope className="h-3.5 w-3.5 text-[#0496FD]" />
                    Doctors
                  </div>
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {data.recommendedDoctors.map((doctor, idx) => (
                      <DoctorResultCard key={doctor.id} doctor={doctor} index={idx} />
                    ))}
                  </div>
                </div>
              )}

            {/* Matched Recovery Stories */}
            {(tab === "OVERVIEW" || tab === "STORIES") &&
              data.matchedStories.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0B2E6B]/70">
                    <BookOpen className="h-3.5 w-3.5 text-[#7CC242]" />
                    Related Recovery Stories
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {data.matchedStories.map((story, idx) => (
                      <motion.div
                        key={story.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, ease: EASE, delay: idx * 0.04 }}
                        className="min-w-0"
                      >
                        <Link
                          href={`/blog/${story.slug}`}
                          className="group flex h-full flex-col justify-between rounded-2xl border border-[#0B2E6B]/10 bg-white p-4 shadow-[0_1px_2px_rgba(10,22,48,0.04)] transition-all hover:-translate-y-0.5 hover:border-[#7CC242]/40 hover:shadow-[0_14px_32px_-16px_rgba(124,194,66,0.35)]"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="truncate font-medium text-[#5C9E23]">
                                {story.disease?.name ?? "Recovery Case"}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] tabular-nums text-slate-500">
                                {formatMatchPercent(story.similarity)}%
                              </span>
                            </div>
                            <h4 className="line-clamp-2 text-xs font-semibold leading-snug text-[#0A1630]">
                              {story.title}
                            </h4>
                          </div>
                          <div className="mt-3 flex items-center justify-between border-t border-[#0B2E6B]/8 pt-2 text-[11px] font-medium text-slate-500">
                            <span className="truncate">
                              {story.doctor?.name ?? story.hospital?.name ?? "Read story"}
                            </span>
                            <ArrowRight className="h-3 w-3 shrink-0 text-[#0496FD] transition-transform group-hover:translate-x-0.5" />
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

            {/* Follow-up Chips */}
            {data.suggestedFollowUps.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {data.suggestedFollowUps.map((followUp) => (
                  <motion.button
                    key={followUp}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onFollowUp(followUp)}
                    className="rounded-full border border-[#0496FD]/20 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0B2E6B] transition-colors hover:border-[#0496FD]/40 hover:bg-[#0496FD]/5"
                  >
                    {followUp}
                  </motion.button>
                ))}
              </div>
            )}

            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              <span>{data.disclaimer}</span>
            </p>
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default function DiscoverChatPage() {
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [input, setInput] = useState("")
  const [city, setCity] = useState("")
  const [searchType, setSearchType] = useState<DiscoverSearchType>("ALL")
  const [showCityInput, setShowCityInput] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  const scrollEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const isBusy = turns.some((t) => t.status === "loading")
  const hasConversation = turns.length > 0

  useEffect(() => {
    if (!turns.length) return
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [turns])

  async function submitPrompt(
    rawQuery: string,
    overrideType: DiscoverSearchType = searchType,
    overrideCity: string = city,
  ) {
    const trimmed = rawQuery.trim()
    if (isBusy) return
    if (trimmed.length < 4) {
      setValidationError("Please enter at least 4 characters describing your need.")
      return
    }

    setValidationError(null)
    setInput("")
    const turnId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const cleanedCity = overrideCity.trim()

    setTurns((prev) => [
      ...prev,
      {
        id: turnId,
        query: trimmed,
        type: overrideType,
        city: cleanedCity,
        status: "loading",
      },
    ])

    try {
      const data = await searchDiscoverStream(
        {
          query: trimmed,
          type: overrideType,
          ...(cleanedCity ? { city: cleanedCity } : {}),
        },
        {
          onSummaryDelta: (delta) => {
            setTurns((prev) =>
              prev.map((item) =>
                item.id === turnId
                  ? {
                      ...item,
                      streamingSummary: (item.streamingSummary ?? "") + delta,
                    }
                  : item,
              ),
            )
          },
        },
      )
      if (data) {
        setTurns((prev) =>
          prev.map((item) =>
            item.id === turnId ? { ...item, status: "done", data } : item,
          ),
        )
      }
    } catch (error) {
      setTurns((prev) =>
        prev.map((item) =>
          item.id === turnId
            ? {
                ...item,
                status: "error",
                errorMessage:
                  error instanceof Error ? error.message : "Request failed",
              }
            : item,
        ),
      )
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault()
    void submitPrompt(input)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      void submitPrompt(input)
    }
  }

  function handleReset() {
    if (isBusy) return
    setTurns([])
    setValidationError(null)
    textareaRef.current?.focus()
  }

  const composer = (
    <motion.div
      layout="position"
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      className="w-full"
    >
      <form
        onSubmit={handleFormSubmit}
        className="rounded-2xl border border-[#0B2E6B]/12 bg-white/90 p-3 shadow-[0_16px_48px_-20px_rgba(11,46,107,0.35)] backdrop-blur transition-all focus-within:border-[#0496FD]/50 focus-within:shadow-[0_20px_56px_-20px_rgba(4,150,253,0.4)] focus-within:ring-4 focus-within:ring-[#0496FD]/10 sm:p-3.5"
      >
        <textarea
          ref={textareaRef}
          rows={hasConversation ? 2 : 3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={500}
          placeholder="Describe your symptoms, condition, or preferred city..."
          className="w-full resize-none bg-transparent px-1.5 pt-0.5 text-sm leading-relaxed text-[#0A1630] placeholder:text-slate-400 focus:outline-none sm:text-[15px]"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#0B2E6B]/8 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative inline-flex rounded-full bg-[#0B2E6B]/5 p-0.5">
              {TYPE_OPTIONS.map((opt) => {
                const active = searchType === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSearchType(opt.value)}
                    className={`relative z-10 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      active ? "text-[#0B2E6B]" : "text-slate-500 hover:text-[#0A1630]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="composer-scope-pill"
                        transition={{
                          type: "spring",
                          stiffness: 440,
                          damping: 34,
                        }}
                        className="absolute inset-0 -z-10 rounded-full bg-white shadow-2xs"
                      />
                    )}
                    {opt.label}
                  </button>
                )
              })}
            </div>

            <AnimatePresence mode="wait">
              {showCityInput || city ? (
                <motion.div
                  key="city-input"
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  className="flex items-center gap-1 overflow-hidden rounded-full border border-[#0496FD]/25 bg-[#0496FD]/5 px-2.5 py-1"
                >
                  <MapPin className="h-3 w-3 shrink-0 text-[#0496FD]" />
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City..."
                    maxLength={100}
                    className="w-24 bg-transparent text-xs text-[#0A1630] placeholder:text-slate-400 focus:outline-none sm:w-28"
                  />
                  <button
                    type="button"
                    aria-label="Clear city"
                    onClick={() => {
                      setCity("")
                      setShowCityInput(false)
                    }}
                    className="text-slate-400 hover:text-[#0B2E6B]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </motion.div>
              ) : (
                <button
                  key="city-btn"
                  type="button"
                  onClick={() => setShowCityInput(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#0B2E6B]/12 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-[#0496FD]/40 hover:text-[#0B2E6B]"
                >
                  <MapPin className="h-3 w-3 text-[#0496FD]" />
                  City
                </button>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden font-mono text-[11px] tabular-nums text-slate-400 sm:inline">
              {input.length}/500
            </span>
            <motion.button
              type="submit"
              disabled={isBusy}
              whileTap={{ scale: 0.94 }}
              aria-label="Send message"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-[#0496FD] to-[#7CC242] text-white shadow-[0_8px_20px_-8px_rgba(4,150,253,0.6)] transition-all hover:shadow-[0_10px_24px_-8px_rgba(4,150,253,0.75)] disabled:opacity-40 disabled:shadow-none"
            >
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4" />
              )}
            </motion.button>
          </div>
        </div>

        {validationError && (
          <p className="mt-2 px-1.5 text-xs font-medium text-red-600">
            {validationError}
          </p>
        )}
      </form>
    </motion.div>
  )

  return (
    <LandingMotion>
      <div className="relative flex h-dvh flex-col overflow-hidden bg-[#F7F9FC]">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-0">
          <div className="animate-aurora absolute -left-[12%] -top-[25%] h-[560px] w-[560px] rounded-full bg-[#0496FD]/15 blur-[120px]" />
          <div
            className="animate-aurora absolute -right-[12%] top-[10%] h-[520px] w-[520px] rounded-full bg-[#7CC242]/15 blur-[120px]"
            style={{ animationDelay: "-6s" }}
          />
          <div className="bg-dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,black,transparent)]" />
        </div>
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <Navigation />

        {/* Single Centered Editorial Chat Column */}
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-hidden px-4 pb-4 pt-20 sm:px-6 sm:pb-6 sm:pt-24">
          <AnimatePresence>
            {hasConversation && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-3 flex items-center justify-between border-b border-[#0B2E6B]/10 pb-2.5"
              >
                <span className="text-xs font-medium text-slate-500">
                  AlivePost <span className="font-semibold text-[#0B2E6B]">Clinical Discovery</span>
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B2E6B]/12 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-[#0496FD]/40 hover:text-[#0B2E6B] disabled:opacity-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  New chat
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {!hasConversation ? (
            /* ── Centered Minimal Welcome State ── */
            <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto py-4">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="mb-7 max-w-xl text-center"
              >
                <Eyebrow>AlivePost Discovery</Eyebrow>
                <h1 className="font-display mt-5 text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0A1630] sm:text-5xl">
                  Find hospitals and doctors by{" "}
                  <span className="bg-gradient-to-r from-[#0496FD] to-[#7CC242] bg-clip-text text-transparent">
                    real recovery outcomes.
                  </span>
                </h1>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Describe symptoms or a condition in detail to surface verified care
                  teams and documented patient stories.
                </p>
              </motion.div>

              <div className="w-full">{composer}</div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE, delay: 0.08 }}
                className="mt-4 grid w-full gap-2 sm:grid-cols-2"
              >
                {PROMPT_STARTERS.map((starter) => {
                  const Icon = starter.icon
                  return (
                    <motion.button
                      key={starter.title}
                      type="button"
                      whileTap={{ scale: 0.99 }}
                      onClick={() => {
                        setSearchType(starter.type)
                        setCity(starter.city)
                        void submitPrompt(starter.query, starter.type, starter.city)
                      }}
                      className="group flex items-center gap-3 rounded-xl border border-[#0B2E6B]/10 bg-white px-3.5 py-2.5 text-left shadow-[0_1px_2px_rgba(10,22,48,0.04)] transition-all hover:-translate-y-0.5 hover:border-[#0496FD]/40 hover:shadow-[0_12px_28px_-14px_rgba(4,150,253,0.35)]"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0496FD]/10 text-[#0496FD] transition-colors group-hover:bg-gradient-to-br group-hover:from-[#0496FD] group-hover:to-[#7CC242] group-hover:text-white">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[#0A1630]">
                          {starter.title}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {starter.subtitle}
                        </p>
                      </div>
                    </motion.button>
                  )
                })}
              </motion.div>
            </div>
          ) : (
            /* ── Active Conversation Stream + Docked Composer ── */
            <>
              <div className="flex-1 space-y-8 overflow-y-auto overflow-x-hidden pb-6 pt-2">
                {turns.map((turn) => (
                  <div key={turn.id} className="space-y-5">
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, ease: EASE }}
                      className="flex justify-end"
                    >
                      <div className="max-w-[85%] space-y-1.5 sm:max-w-[75%]">
                        <div className="rounded-2xl rounded-br-sm bg-[#0A1630] px-4 py-2.5 text-sm leading-relaxed text-white shadow-[0_10px_28px_-14px_rgba(10,22,48,0.6)]">
                          {turn.query}
                        </div>
                        {(turn.city || turn.type !== "ALL") && (
                          <div className="flex justify-end gap-1.5 text-[10px] font-medium text-slate-500">
                            {turn.type !== "ALL" && (
                              <span className="rounded-md border border-[#0496FD]/20 bg-[#0496FD]/5 px-2 py-0.5 text-[#0B2E6B]">
                                {turn.type === "HOSPITALS"
                                  ? "Hospitals only"
                                  : "Doctors only"}
                              </span>
                            )}
                            {turn.city && (
                              <span className="rounded-md border border-[#0B2E6B]/10 bg-white px-2 py-0.5">
                                {turn.city}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>

                    <AssistantTurn
                      turn={turn}
                      onFollowUp={(followUpPrompt) => {
                        void submitPrompt(followUpPrompt)
                      }}
                    />
                  </div>
                ))}
                <div ref={scrollEndRef} className="h-1" />
              </div>

              <div className="pt-2">{composer}</div>
            </>
          )}
        </main>
        </div>
      </div>
    </LandingMotion>
  )
}
