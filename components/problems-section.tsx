"use client"

import { motion } from "framer-motion"
import { CheckCircle2, HeartPulse, Search } from "lucide-react"
import { EASE, SectionHeading } from "./landing/primitives"

const gaps = [
  {
    number: "01",
    title: "The Recovery Gap",
    icon: HeartPulse,
    highlight: "Treatment is only one part of the healthcare journey.",
    description:
      "After leaving the hospital, patients still need structured guidance, follow-up, and a continuous connection with their treating team.",
    points: [
      "Limited and irregular post-treatment follow-up",
      "Difficulty following medication, diet, and exercise plans",
      "Recovery progress not clearly visible to the hospital",
      "Doctors have limited structured visibility between visits",
    ],
  },
  {
    number: "02",
    title: "The Hospital Discovery Gap",
    icon: Search,
    highlight: "“Which hospital has successfully treated patients like me?”",
    description:
      "When facing a medical condition, patients lack reliable, condition-specific proof of which hospitals have real experience recovering similar cases.",
    points: [
      "Relevant treatment experience is not easily discoverable",
      "Hard to identify hospitals with similar case experience",
      "Generic ratings and reviews lack documented recovery context",
      "Patients need meaningful, condition-specific insights",
    ],
  },
]

export function ProblemsSection() {
  return (
    <section id="problems" className="relative isolate overflow-hidden bg-[#07122A] px-6 py-28 md:py-36">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-line-grid-dark absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,black,transparent)]" />
        <div className="absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0496FD]/25 blur-[140px]" />
      </div>

      <div className="mx-auto max-w-6xl">
        <SectionHeading
          dark
          eyebrow="Why we exist"
          title={
            <>
              Healthcare today has
              <br className="hidden md:block" />
              <span className="text-white/40"> two critical gaps.</span>
            </>
          }
          description="Patients need the right hospital before treatment, and continued hospital support after treatment."
        />

        <div className="mt-20 grid gap-6 md:grid-cols-2">
          {gaps.map((gap, i) => {
            const Icon = gap.icon
            return (
              <motion.article
                key={gap.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.8, ease: EASE, delay: i * 0.12 }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-8 transition-colors duration-500 hover:bg-white/[0.06] md:p-10"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#7CC242]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-[#7CC242]">
                      Gap {gap.number}
                    </span>
                  </div>
                </div>

                <h3 className="font-display mt-6 text-2xl font-semibold tracking-[-0.025em] text-white md:text-3xl">
                  {gap.title}
                </h3>
                <p className="mt-3 rounded-2xl border border-white/10 bg-[#0A1A3A]/80 px-4 py-3 text-[15px] font-medium text-[#EAF4FF]">
                  {gap.highlight}
                </p>
                <p className="mt-4 text-base leading-relaxed text-white/65">{gap.description}</p>

                <ul className="mt-6 space-y-3 border-t border-white/10 pt-6">
                  {gap.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm leading-relaxed text-white/75">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0496FD]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <span className="absolute inset-x-8 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-[#0496FD] to-[#7CC242] transition-transform duration-700 group-hover:scale-x-100 md:inset-x-10" />
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
