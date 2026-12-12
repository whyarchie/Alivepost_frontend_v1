"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Check, ClipboardList, HeartPulse, TrendingUp } from "lucide-react"
import { EASE, SectionHeading } from "./landing/primitives"
import { cn } from "@/lib/utils"

const audiences = [
  {
    key: "hospitals",
    tab: "Hospitals",
    icon: TrendingUp,
    heading: "Extend your relationship beyond treatment",
    body: "Maintain a structured post-discharge connection via an on-site AlivePost Recovery Department without overburdening hospital staff — while building documented recovery experience for future discovery.",
    benefits: [
      "On-site Recovery Department & dedicated team",
      "Continuous visibility into patient recovery",
      "Documented condition-wise recovery evidence",
      "Future hospital discovery opportunity",
    ],
    accent: "from-[#3FB6C9] to-[#7CC242]",
  },
  {
    key: "patients",
    tab: "Patients",
    icon: HeartPulse,
    heading: "Your recovery deserves continued support",
    body: "Go home with a clear recovery plan, timely reminders, family involvement, and responsive care coordination — and benefit from more informed hospital discovery as verified experience grows.",
    benefits: [
      "Structured daily recovery plan & reminders",
      "Ongoing connection with your treating hospital",
      "Human Care Coordination Team support",
      "Family participation & easy concern raising",
    ],
    accent: "from-[#0496FD] to-[#3FB6C9]",
  },
  {
    key: "doctors",
    tab: "Doctors",
    icon: ClipboardList,
    heading: "Structured daily reports, not noise",
    body: "AlivePost organizes daily patient responses and coordinates routine questions first, delivering clear clinical summaries so treating doctors can act quickly on meaningful updates.",
    benefits: [
      "Organized daily recovery summaries",
      "Triaged concerns & escalation workflow",
      "Visibility into medication & activity adherence",
      "Timely guidance communicated back to patients",
    ],
    accent: "from-[#0B2E6B] to-[#0496FD]",
  },
]

export function ValuePropSection() {
  const [active, setActive] = useState(audiences[0].key)
  const current = audiences.find((a) => a.key === active)!
  const Icon = current.icon

  return (
    <section id="value" className="relative bg-[#F7F9FC] px-6 py-28 md:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Customer value"
          title="Better-connected hospitals. Better-supported patients."
          description="Creating measurable value across hospitals, patients, and doctors throughout the complete recovery journey."
        />

        <div className="mt-14 flex justify-center">
          <div role="tablist" className="inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-sm">
            {audiences.map((a) => (
              <button
                key={a.key}
                role="tab"
                aria-selected={active === a.key}
                onClick={() => setActive(a.key)}
                className={cn(
                  "relative rounded-full px-5 py-2 text-sm font-medium transition-colors md:px-7",
                  active === a.key ? "text-white" : "text-slate-600 hover:text-[#0A1630]"
                )}
              >
                {active === a.key && (
                  <motion.span
                    layoutId="audience-pill"
                    className="absolute inset-0 rounded-full bg-[#0A1630]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative z-10">For {a.tab}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.key}
              role="tabpanel"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="grid items-stretch md:grid-cols-2"
            >
              <div className="p-8 md:p-12">
                <span
                  className={cn(
                    "inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white",
                    current.accent
                  )}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="font-display mt-6 text-3xl font-semibold tracking-[-0.03em] text-[#0A1630] md:text-4xl">
                  {current.heading}
                </h3>
                <p className="mt-4 text-lg leading-relaxed text-slate-600">{current.body}</p>
              </div>
              <div className="relative flex flex-col justify-center gap-3 overflow-hidden bg-gradient-to-br from-[#F2F7FF] to-[#F4FAEE] p-8 md:p-12">
                {current.benefits.map((b, i) => (
                  <motion.div
                    key={b}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.1, duration: 0.5, ease: EASE }}
                    className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-slate-200/80"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7CC242]/15 text-[#4E8F1C]">
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </span>
                    <span className="text-base font-medium text-[#0A1630]">{b}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
