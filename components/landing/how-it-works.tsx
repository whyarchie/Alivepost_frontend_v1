"use client"

import { motion } from "framer-motion"
import { BarChart3, ClipboardList, HeartHandshake, Search } from "lucide-react"
import { EASE, SectionHeading } from "./primitives"

const steps = [
  {
    icon: HeartHandshake,
    title: "Support recovery",
    body: "Help hospitals maintain a structured post-treatment connection through the AlivePost Recovery Program.",
  },
  {
    icon: ClipboardList,
    title: "Document experience",
    body: "Capture patient recovery journeys cleanly — including milestones, check-ins, and doctor follow-ups.",
  },
  {
    icon: BarChart3,
    title: "Develop intelligence",
    body: "Turn documented, consented recovery records into structured, condition-specific hospital insights.",
  },
  {
    icon: Search,
    title: "Enable discovery",
    body: "Help tomorrow's patients discover hospitals with relevant, documented treatment and recovery experience.",
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative bg-white px-6 py-28 md:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="How it works"
          title="The AlivePost journey: from recovery to discovery."
          description="Today's structured patient recovery builds tomorrow's trusted healthcare intelligence — in four connected stages."
        />

        <div className="relative mt-20">
          {/* connector */}
          <div aria-hidden className="absolute left-0 right-0 top-7 hidden h-px bg-slate-200 lg:block">
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: "-120px" }}
              transition={{ duration: 1.6, ease: EASE }}
              className="h-full origin-left bg-gradient-to-r from-[#0496FD] to-[#7CC242]"
            />
          </div>

          <ol className="grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {steps.map(({ icon: Icon, title, body }, i) => (
              <motion.li
                key={title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.2 + i * 0.15 }}
                className="relative"
              >
                <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#0A1630] shadow-[0_10px_30px_-12px_rgba(11,46,107,0.3)]">
                  <Icon className="h-6 w-6" />
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#0A1630] text-[11px] font-semibold text-white">
                    {i + 1}
                  </span>
                </div>
                <h3 className="font-display mt-6 text-xl font-semibold tracking-[-0.02em] text-[#0A1630]">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{body}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
