"use client"

import { motion } from "framer-motion"
import { ClipboardCheck, Hospital, Lock, Stethoscope } from "lucide-react"
import { EASE, SectionHeading } from "./landing/primitives"

const features = [
  {
    icon: Stethoscope,
    title: "Clinically guided workflows",
    body: "Shaped through doctor interviews, patient surveys, and clinical expert reviews of recovery plans.",
  },
  {
    icon: Lock,
    title: "Consent-based & encrypted",
    body: "Protected health communication with strict patient consent before any recovery journey informs discovery.",
  },
  {
    icon: Hospital,
    title: "No HIS / HIMS dependency",
    body: "Operates cleanly alongside existing hospital processes through an on-site AlivePost Recovery Department.",
  },
  {
    icon: ClipboardCheck,
    title: "Proven via a ~20-day pilot",
    body: "Begin with a focused ~20-patient pilot to measure workflow fit, engagement, and clinical value before expanding.",
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="relative bg-white px-6 py-28 md:py-36">
      <div className="mx-auto grid max-w-6xl gap-16 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <SectionHeading
          align="left"
          eyebrow="Credibility & trust"
          title="India first. Clinically grounded execution."
          description="AlivePost pairs clinical governance, privacy-protected consent, and dedicated on-ground hospital support from day one."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, body }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, ease: EASE, delay: i * 0.08 }}
              className="group rounded-3xl border border-slate-200/80 bg-[#F7F9FC] p-6 transition-colors duration-300 hover:border-[#0496FD]/30 hover:bg-white"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#0B2E6B] shadow-sm ring-1 ring-slate-200 transition-colors group-hover:bg-[#0A1630] group-hover:text-white group-hover:ring-[#0A1630]">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-display mt-5 text-lg font-semibold tracking-[-0.02em] text-[#0A1630]">{title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">{body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
