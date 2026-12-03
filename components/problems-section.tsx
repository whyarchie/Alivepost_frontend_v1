"use client"

import { motion } from "framer-motion"
import { CountUp, EASE, SectionHeading } from "./landing/primitives"

const problems = [
  {
    value: 60,
    prefix: "",
    suffix: "%",
    label: "of patients",
    description: "fail to follow full prescription instructions after discharge.",
  },
  {
    value: 18,
    prefix: "",
    suffix: "%",
    label: "unplanned readmissions",
    description: "driven by missed medicines and ignored symptoms.",
  },
  {
    value: 52,
    prefix: "$",
    suffix: "B",
    label: "every year",
    description: "lost to the healthcare system through preventable readmissions.",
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
          eyebrow="The problem"
          title={
            <>
              The black hole of care
              <br className="hidden md:block" />
              <span className="text-white/40"> starts at the hospital door.</span>
            </>
          }
          description="Without structured follow-up, the gap between hospital discharge and home recovery silently drives complications and readmissions."
        />

        <div className="mt-20 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 md:grid-cols-3">
          {problems.map((p, i) => (
            <motion.div
              key={p.label}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8, ease: EASE, delay: i * 0.12 }}
              className="group relative bg-[#07122A] p-8 transition-colors duration-500 hover:bg-[#0A1A3A] md:p-10"
            >
              <p className="font-display text-6xl font-semibold tracking-[-0.05em] text-white md:text-7xl">
                <CountUp value={p.value} prefix={p.prefix} suffix={p.suffix} />
              </p>
              <p className="mt-6 text-sm font-medium uppercase tracking-[0.14em] text-[#7CC242]">{p.label}</p>
              <p className="mt-2 text-base leading-relaxed text-white/60">{p.description}</p>
              <span className="absolute inset-x-8 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-[#0496FD] to-[#7CC242] transition-transform duration-700 group-hover:scale-x-100 md:inset-x-10" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
