"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowRight,
  BellRing,
  BrainCircuit,
  Check,
  ClipboardList,
  HeartPulse,
  Home,
  Pill,
  Smartphone,
  Stethoscope,
  type LucideIcon,
} from "lucide-react"
import { PageHero, primaryButton, secondaryButton } from "@/components/landing/page-hero"
import { CountUp, EASE, SectionHeading } from "@/components/landing/primitives"
import { cn } from "@/lib/utils"

// ─── Solution modules ────────────────────────────────────────────────
const modules: {
  title: string
  description: string
  icon: LucideIcon
  features: string[]
}[] = [
  {
    title: "Digital Discharge Planning",
    description:
      "Comprehensive digital care plans, risk assessments, and personalized instructions delivered instantly to patients.",
    icon: ClipboardList,
    features: [
      "Automated care plan generation",
      "Risk stratification scoring",
      "Personalized recovery timelines",
      "Multi-language support",
    ],
  },
  {
    title: "Patient Companion App",
    description:
      "A unified interface for medication reminders, educational content, tele-consults, and real-time family updates.",
    icon: Smartphone,
    features: [
      "Medication tracking & reminders",
      "Educational video library",
      "In-app tele-consultations",
      "Family member access portal",
    ],
  },
  {
    title: "AI Follow-Up Engine",
    description:
      "Automated daily check-ins with NLP-driven risk scoring to identify deteriorating patients before readmission.",
    icon: BrainCircuit,
    features: [
      "Natural language processing",
      "Predictive risk algorithms",
      "Symptom severity tracking",
      "Automated escalation protocols",
    ],
  },
  {
    title: "Smart Pharmacy",
    description:
      "Predictive medication refills and cold-chain doorstep delivery ensuring 100% adherence to prescriptions.",
    icon: Pill,
    features: ["Smart refill predictions", "Cold-chain logistics", "Same-day delivery", "Medication reconciliation"],
  },
  {
    title: "Predictive Alert System",
    description: "Real-time alerts for non-recovery signs triggering proactive outreach from hospital care teams.",
    icon: BellRing,
    features: [
      "Real-time vital monitoring",
      "Customizable alert thresholds",
      "Care team notifications",
      "Action tracking dashboard",
    ],
  },
  {
    title: "Home Hospital Services",
    description:
      "Extension of hospital services including nursing, remote patient monitoring (RPM), and devices at home.",
    icon: Home,
    features: [
      "In-home nursing visits",
      "RPM device integration",
      "Diagnostic sample collection",
      "IV therapy & wound care",
    ],
  },
]

// ─── Integration flow ────────────────────────────────────────────────
const integrationSteps = [
  { icon: Stethoscope, title: "Patient discharge", description: "System automatically captures discharge data." },
  { icon: ClipboardList, title: "Digital care plan", description: "AI generates personalized recovery protocols." },
  { icon: HeartPulse, title: "Active monitoring", description: "Daily check-ins and real-time vital tracking." },
  { icon: BellRing, title: "Proactive care", description: "Alerts trigger immediate intervention." },
]

// ─── Impact metrics ──────────────────────────────────────────────────
const metrics = [
  {
    title: "Readmission reduction",
    description:
      "Significant decrease in 30-day hospital readmissions through proactive monitoring and early intervention protocols.",
    value: 30,
    suffix: "%",
  },
  {
    title: "Patient satisfaction",
    description:
      "Net Promoter Score achieved through personalized care plans, 24/7 support access, and seamless family engagement.",
    value: 95,
    suffix: "%",
  },
  {
    title: "Patient lifetime value",
    description:
      "Average increase in patient lifetime value through extended care services, pharmacy integration, and RPM programs.",
    value: 3,
    suffix: "x",
  },
]

function ModuleExplorer() {
  const [active, setActive] = useState(0)
  const current = modules[active]
  const Icon = current.icon

  return (
    <div className="mt-16 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Module list */}
      <div role="tablist" aria-orientation="vertical" className="flex flex-col gap-2">
        {modules.map((m, i) => {
          const MIcon = m.icon
          const isActive = i === active
          return (
            <button
              key={m.title}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActive(i)}
              className={cn(
                "group relative flex items-center gap-4 overflow-hidden rounded-2xl border px-4 py-4 text-left transition-all duration-300",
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
              <span className="flex-1">
                <span className={cn("block text-xs font-medium", isActive ? "text-white/50" : "text-slate-400")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-display block text-[17px] font-semibold tracking-[-0.01em]">{m.title}</span>
              </span>
              <ArrowRight
                className={cn(
                  "h-4 w-4 transition-all",
                  isActive ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-60"
                )}
              />
            </button>
          )
        })}
      </div>

      {/* Detail panel */}
      <div className="relative min-h-[420px] overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-[#F2F7FF] via-white to-[#F4FAEE] p-8 md:p-12">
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
            className="relative"
          >
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0496FD] to-[#7CC242] text-white shadow-lg shadow-[#0496FD]/20">
              <Icon className="h-7 w-7" />
            </span>
            <p className="mt-8 text-sm font-medium text-slate-400">
              Module {String(active + 1).padStart(2, "0")} / {String(modules.length).padStart(2, "0")}
            </p>
            <h3 className="font-display mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#0A1630] md:text-4xl">
              {current.title}
            </h3>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600">{current.description}</p>

            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {current.features.map((f, i) => (
                <motion.li
                  key={f}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.06, duration: 0.4, ease: EASE }}
                  className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-sm ring-1 ring-slate-200/80"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#7CC242]/15 text-[#4E8F1C]">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <span className="text-[15px] font-medium text-[#0A1630]">{f}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

export default function Solutions() {
  return (
    <div className="relative bg-white">
      <PageHero
        eyebrow="Solutions"
        title={
          <>
            The digital hospital <br className="hidden sm:block" />
            <span className="text-brand-gradient">care ecosystem.</span>
          </>
        }
        description="Six integrated modules delivering seamless post-discharge continuity and revenue growth."
      >
        <Link href="/contact" className={primaryButton}>
          Schedule a demo
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
        <a href="#modules" className={secondaryButton}>
          Explore the modules
        </a>
      </PageHero>

      {/* Modules */}
      <section id="modules" className="scroll-mt-24 px-6 py-28 md:py-36">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Platform modules"
            title="Everything your hospital needs."
            description="Six purpose-built modules that work together to create a complete post-discharge care ecosystem."
          />
          <ModuleExplorer />
        </div>
      </section>

      {/* Integration flow */}
      <section className="relative isolate overflow-hidden bg-[#07122A] px-6 py-28 md:py-36">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-line-grid-dark absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,black,transparent)]" />
          <div className="absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0496FD]/25 blur-[140px]" />
        </div>
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            dark
            eyebrow="How it works"
            title="Seamless integration with your hospital."
            description="Our platform integrates directly with your existing hospital management systems."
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
              {integrationSteps.map(({ icon: Icon, title, description }, i) => (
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

      {/* Impact metrics */}
      <section className="bg-[#F7F9FC] px-6 py-28 md:py-36">
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="Proven results" title="Measurable impact on patient outcomes." />
          <div className="mt-16 grid gap-4 md:grid-cols-3">
            {metrics.map((m, i) => (
              <motion.div
                key={m.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.7, ease: EASE, delay: i * 0.12 }}
                className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-8 transition-shadow duration-500 hover:shadow-[0_30px_60px_-30px_rgba(11,46,107,0.25)]"
              >
                <p className="font-display text-brand-gradient text-7xl font-semibold tracking-[-0.05em]">
                  <CountUp value={m.value} suffix={m.suffix} />
                </p>
                <h3 className="font-display mt-6 text-xl font-semibold tracking-[-0.02em] text-[#0A1630]">{m.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{m.description}</p>
                <span className="absolute inset-x-8 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-[#0496FD] to-[#7CC242] transition-transform duration-700 group-hover:scale-x-100" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
