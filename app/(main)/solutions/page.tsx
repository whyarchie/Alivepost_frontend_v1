"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import {
  Activity,
  ArrowRight,
  BellRing,
  BrainCircuit,
  Check,
  ClipboardCheck,
  ClipboardList,
  HeartHandshake,
  Home,
  Hospital,
  LayoutDashboard,
  PlayCircle,
  Search,
  Smartphone,
  Users,
  type LucideIcon,
} from "lucide-react"
import { PageHero, primaryButton, secondaryButton } from "@/components/landing/page-hero"
import { EASE, SectionHeading } from "@/components/landing/primitives"
import { cn } from "@/lib/utils"

// ─── Solution modules ────────────────────────────────────────────────
const modules: {
  title: string
  status: string
  statusTone: "live" | "next" | "future"
  description: string
  icon: LucideIcon
  features: string[]
}[] = [
  {
    title: "Hospital Dashboard",
    status: "Live Now",
    statusTone: "live",
    description:
      "The clinical workspace for hospital staff and care teams to enroll discharged patients, configure condition-wise check-ins, and act on recovery reports.",
    icon: LayoutDashboard,
    features: [
      "Patient onboarding & recovery plan setup",
      "Condition-wise check-in question sets",
      "Call & reminder scheduling (meds, diet, exercise)",
      "Daily printable & digital doctor reports",
    ],
  },
  {
    title: "Patient & Family Companion App",
    status: "Live Now",
    statusTone: "live",
    description:
      "An accessible daily interface keeping patients and authorized family members guided, connected, and able to raise concerns quickly.",
    icon: Smartphone,
    features: [
      "Daily recovery plan timeline (Day 1 to completion)",
      "Simple health check-in responses",
      "Medication, diet & activity reminders",
      "Chat / raise a concern with family participation",
    ],
  },
  {
    title: "Care Coordination & Recovery Department",
    status: "Live Now",
    statusTone: "live",
    description:
      "Beyond technology: a dedicated AlivePost Care Coordination Team and on-site hospital Recovery Department handling follow-ups and doctor triage end-to-end.",
    icon: HeartHandshake,
    features: [
      "On-site AlivePost workspace & representative",
      "Manual & scheduled patient follow-up calls",
      "Concern triage & clinical escalation to doctors",
      "No HIS/HIMS dependency — minimal staff disruption",
    ],
  },
  {
    title: "Hospital Discovery Intelligence",
    status: "Next Phase",
    statusTone: "next",
    description:
      "Progressive discovery layer powered by consented, documented journeys inside the AlivePost Recovery Program — helping patients find hospitals experienced in conditions like theirs.",
    icon: Search,
    features: [
      "Search hospitals by medical condition",
      "Documented recovery & follow-up summaries",
      "Consented patient recovery stories",
      "Verified, privacy-protected hospital insights",
    ],
  },
  {
    title: "Connected Monitoring & AI Risk Intelligence",
    status: "Future Development",
    statusTone: "future",
    description:
      "Automatic home medical device capture paired with AI risk analysis to detect subtle changes across vitals, symptoms, and adherence early.",
    icon: BrainCircuit,
    features: [
      "BP, glucose, weight, temp, SpO₂ & wearable sync",
      "Automated risk tiers (High Risk / At Risk / On Track)",
      "Unusual pattern & deviation detection",
      "Real-time vital alerts for hospital care teams",
    ],
  },
  {
    title: "Complete Home Care Services",
    status: "Future Ecosystem",
    statusTone: "future",
    description:
      "Verified partner coordination bringing post-discharge medicines, hospital-grade equipment, nursing care, and doctor consultations to the patient's home.",
    icon: Home,
    features: [
      "Prescription-based home medicine delivery",
      "Hospital-grade home equipment (bed, oxygen, wheelchair)",
      "Qualified home nursing care & daily support",
      "Doctor consultations and home visits",
    ],
  },
]

// ─── Implementation playbook stages ──────────────────────────────────
const playbookSteps = [
  {
    icon: Users,
    title: "Engage & align",
    description: "Meet doctors, nursing leadership, admins, and patients to design a hospital-specific rollout plan.",
  },
  {
    icon: ClipboardList,
    title: "Demo Day & ~20-day pilot",
    description: "Run a hands-on platform walkthrough and validate value with ~20 patients over ~20 days.",
  },
  {
    icon: Hospital,
    title: "On-site Recovery Department",
    description: "Set up an on-site AlivePost workstation with a dedicated team managing enrolment and daily triage.",
  },
  {
    icon: ClipboardCheck,
    title: "Daily reports & scale",
    description: "Deliver structured daily reports for doctors, measure KPIs, and expand across departments (100+ patients).",
  },
]

// ─── Pilot governance & KPIs ─────────────────────────────────────────
const kpiGroups = [
  {
    icon: Users,
    eyebrow: "Onboarding & Engagement",
    title: "Patient Enrolment & Response Rate",
    description:
      "Tracks eligible patients enrolled into the Recovery Program before leaving the hospital and the percentage responding to daily check-ins and scheduled follow-ups.",
  },
  {
    icon: Activity,
    eyebrow: "Clinical Execution",
    title: "Adherence & Early Intervention",
    description:
      "Measures medication, diet, and activity adherence alongside timely escalation and clinical action on early warning concerns before complications grow.",
  },
  {
    icon: BellRing,
    eyebrow: "Hospital & Doctor Value",
    title: "Doctor Utility & Patient Experience",
    description:
      "Evaluates structured daily report usefulness, patient satisfaction feedback, and long-term continuity across departments prior to hospital-wide expansion.",
  },
]

const statusStyles = {
  live: "bg-[#7CC242]/15 text-[#3F7A14] ring-1 ring-[#7CC242]/30",
  next: "bg-[#0496FD]/12 text-[#0B5CA8] ring-1 ring-[#0496FD]/25",
  future: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/80",
} as const

function ModuleDetailCard({ current, index }: { current: (typeof modules)[number]; index: number }) {
  const Icon = current.icon
  return (
    <div className="relative min-w-0 overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-[#F2F7FF] via-white to-[#F4FAEE] p-6 sm:p-8 md:p-12 lg:min-h-[420px]">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#0496FD]/10 blur-3xl"
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={current.title}
          role="tabpanel"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="relative min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0496FD] to-[#7CC242] text-white shadow-lg shadow-[#0496FD]/20 sm:h-14 sm:w-14">
              <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
            </span>
            <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", statusStyles[current.statusTone])}>
              {current.status}
            </span>
          </div>
          <p className="mt-6 text-sm font-medium text-slate-400 sm:mt-8">
            Module {String(index + 1).padStart(2, "0")} / {String(modules.length).padStart(2, "0")}
          </p>
          <h3 className="font-display mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#0A1630] sm:text-3xl md:text-4xl">
            {current.title}
          </h3>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600 sm:mt-4 sm:text-lg">{current.description}</p>

          <ul className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2">
            {current.features.map((f, i) => (
              <motion.li
                key={f}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.06, duration: 0.4, ease: EASE }}
                className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/80 sm:items-center sm:py-3.5"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7CC242]/15 text-[#4E8F1C] sm:mt-0">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                <span className="min-w-0 text-sm font-medium text-[#0A1630] sm:text-[15px]">{f}</span>
              </motion.li>
            ))}
          </ul>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function ModuleExplorer() {
  const [active, setActive] = useState(0)
  const current = modules[active]

  return (
    <div className="mt-10 grid min-w-0 grid-cols-1 gap-4 lg:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Module list (accordion inline detail on mobile, selector list on desktop) */}
      <div role="tablist" aria-orientation="vertical" className="flex min-w-0 flex-col gap-2.5">
        {modules.map((m, i) => {
          const MIcon = m.icon
          const isActive = i === active
          return (
            <div key={m.title} className="min-w-0 space-y-2.5">
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(i)}
                className={cn(
                  "group relative flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl border px-3.5 py-3.5 text-left transition-all duration-300 sm:gap-4 sm:px-4 sm:py-4",
                  isActive
                    ? "border-[#0A1630] bg-[#0A1630] text-white shadow-[0_20px_40px_-20px_rgba(10,22,48,0.6)]"
                    : "border-slate-200/80 bg-white text-[#0A1630] hover:border-slate-300"
                )}
              >
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                    isActive ? "bg-white/10 text-[#7CC242]" : "bg-[#F2F7FF] text-[#0496FD]"
                  )}
                >
                  <MIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={cn("text-xs font-medium", isActive ? "text-white/50" : "text-slate-400")}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        isActive ? "bg-white/15 text-white" : statusStyles[m.statusTone]
                      )}
                    >
                      {m.status}
                    </span>
                  </span>
                  <span className="font-display mt-0.5 block text-base font-semibold leading-snug tracking-[-0.01em] sm:text-[17px]">
                    {m.title}
                  </span>
                </span>
                <ArrowRight
                  className={cn(
                    "h-4 w-4 shrink-0 transition-all",
                    isActive
                      ? "rotate-90 opacity-100 lg:rotate-0 lg:translate-x-0"
                      : "-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-60"
                  )}
                />
              </button>

              {/* Inline expanded detail on mobile & tablet */}
              {isActive && (
                <div className="lg:hidden">
                  <ModuleDetailCard current={m} index={i} />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Desktop detail panel */}
      <div className="hidden min-w-0 lg:block">
        <ModuleDetailCard current={current} index={active} />
      </div>
    </div>
  )
}

export default function Solutions() {
  return (
    <div className="relative overflow-x-clip bg-white">
      <PageHero
        eyebrow="Solutions & Ecosystem"
        title={
          <>
            One connected platform, <br className="hidden sm:block" />
            <span className="text-brand-gradient">from treatment to full recovery.</span>
          </>
        }
        description="Explore what hospitals deploy immediately in Day 1 pilots — alongside our expanding roadmap for discovery, connected monitoring, and home care."
      >
        <Link href="/contact" className={primaryButton}>
          Schedule Demo Day
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
        <a href="#modules" className={secondaryButton}>
          Explore the modules
        </a>
      </PageHero>

      {/* Project Explainer Video */}
      <section id="overview" className="scroll-mt-24 border-b border-slate-100 bg-white px-4 py-16 sm:px-6 md:py-28">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            eyebrow="Project overview"
            title="See how AlivePost works."
            description="A quick walkthrough of the AlivePost platform — connecting hospitals, care coordination teams, and recovering patients."
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.08 }}
            className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-[#F7F9FC] p-2 shadow-[0_24px_70px_-30px_rgba(11,46,107,0.2)]"
          >
            <div className="relative aspect-video w-full overflow-hidden rounded-[20px] bg-[#0A1630]">
              <iframe
                className="absolute inset-0 h-full w-full"
                src="https://www.youtube.com/embed/gA98IsS3WEQ?rel=0"
                title="AlivePost project explanation video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                loading="lazy"
              />
            </div>
            <div className="flex flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0496FD]/10 text-[#0496FD]">
                  <PlayCircle className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#0A1630]">Project Overview &amp; Platform Walkthrough</p>
                  <p className="text-xs text-slate-500">
                    Learn how AlivePost connects hospitals, care teams, and recovering patients.
                  </p>
                </div>
              </div>
              <a
                href="https://youtu.be/gA98IsS3WEQ"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0B2E6B] transition-colors hover:border-[#0496FD]/40 hover:bg-[#F2F7FF] sm:self-auto"
              >
                Watch on YouTube
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Modules */}
      <section id="modules" className="scroll-mt-24 px-4 py-16 sm:px-6 md:py-36">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Platform modules"
            title="Live operations today. Expanding intelligence next."
            description="Three live core pillars run inside hospital pilots today, laying the foundation for condition-based discovery, device telemetry, and home care."
          />
          <ModuleExplorer />
        </div>
      </section>

      {/* Implementation Playbook */}
      <section id="playbook" className="scroll-mt-24 relative isolate overflow-hidden bg-[#07122A] px-4 py-16 sm:px-6 md:py-36">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-line-grid-dark absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,black,transparent)]" />
          <div className="absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0496FD]/25 blur-[140px]" />
        </div>
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            dark
            eyebrow="Hospital implementation playbook"
            title="We don't just install software. We run an on-site recovery operation."
            description="No HIS/HIMS integration dependency — AlivePost establishes a dedicated Recovery Department inside the hospital in phased, minimal-disruption steps."
          />

          <div className="relative mt-20">
            <div aria-hidden className="absolute left-0 right-0 top-7 hidden h-px bg-white/10 lg:block">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, margin: "-120px" }}
                transition={{ duration: 1.6, ease: EASE }}
                className="h-full origin-left bg-gradient-to-r from-[#0496FD] to-[#7CC242]"
              />
            </div>
            <ol className="grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {playbookSteps.map(({ icon: Icon, title, description }, i) => (
                <motion.li
                  key={title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.2 + i * 0.15 }}
                >
                  <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-[#0A1A3A] text-white">
                    <Icon className="h-6 w-6" />
                    <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#0496FD] to-[#7CC242] text-[11px] font-semibold text-white">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="font-display mt-6 text-xl font-semibold tracking-[-0.02em] text-white">{title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/60">{description}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Pilot Governance & KPIs */}
      <section className="bg-[#F7F9FC] px-4 py-16 sm:px-6 md:py-36">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Pilot governance & KPIs"
            title="Start small with ~20 patients. Measure everything."
            description="Every hospital rollout begins with a focused ~20-day pilot evaluated jointly across clear operational and clinical indicators."
          />
          <div className="mt-10 grid gap-4 md:mt-16 md:grid-cols-3">
            {kpiGroups.map((item, i) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.7, ease: EASE, delay: i * 0.12 }}
                  className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 transition-shadow duration-500 hover:shadow-[0_30px_60px_-30px_rgba(11,46,107,0.25)] sm:p-8"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2F7FF] text-[#0496FD]">
                    <Icon className="h-6 w-6" />
                  </span>
                  <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#7CC242]">{item.eyebrow}</p>
                  <h3 className="font-display mt-2 text-xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{item.description}</p>
                  <span className="absolute inset-x-8 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-[#0496FD] to-[#7CC242] transition-transform duration-700 group-hover:scale-x-100" />
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
