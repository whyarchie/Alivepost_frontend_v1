"use client"

import { motion } from "framer-motion"
import { BellRing, Bot, Pill, Truck } from "lucide-react"
import { EASE, SectionHeading } from "./landing/primitives"
import { cn } from "@/lib/utils"

function BentoCard({
  className,
  title,
  description,
  index,
  children,
}: {
  className?: string
  title: string
  description: string
  index: number
  children: React.ReactNode
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE, delay: index * 0.1 }}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-2 shadow-[0_1px_0_rgba(11,46,107,0.04)] transition-shadow duration-500 hover:shadow-[0_30px_60px_-30px_rgba(11,46,107,0.25)]",
        className
      )}
    >
      <div className="relative flex min-h-[220px] flex-1 items-center justify-center overflow-hidden rounded-[20px] bg-gradient-to-br from-[#F2F7FF] to-[#F4FAEE] p-6">
        {children}
      </div>
      <div className="px-5 pb-5 pt-6">
        <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-[#0A1630]">{title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{description}</p>
      </div>
    </motion.article>
  )
}

/* ---------- mini UI visuals ---------- */

function CheckInVisual() {
  const lines = [
    { from: "ai", text: "Good morning! How is your breathing today compared to yesterday?" },
    { from: "patient", text: "A little harder when I climb stairs." },
    { from: "ai", text: "Thanks. I've flagged this for your care team — a nurse will call you shortly." },
  ]
  return (
    <div className="w-full max-w-md space-y-2.5">
      {lines.map((l, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 + i * 0.35, duration: 0.5, ease: EASE }}
          className={cn("flex items-end gap-2", l.from === "patient" && "justify-end")}
        >
          {l.from === "ai" && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0A1630] text-white">
              <Bot className="h-3.5 w-3.5" />
            </span>
          )}
          <p
            className={cn(
              "max-w-[80%] rounded-2xl px-3.5 py-2 text-[13px] leading-snug shadow-sm",
              l.from === "ai"
                ? "rounded-bl-md bg-white text-slate-700 ring-1 ring-slate-200/80"
                : "rounded-br-md bg-[#0496FD] text-white"
            )}
          >
            {l.text}
          </p>
        </motion.div>
      ))}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 1.6, duration: 0.4 }}
        className="ml-9 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Risk score raised · Moderate
      </motion.div>
    </div>
  )
}

function RefillVisual() {
  const steps = [
    { icon: Pill, label: "Refill predicted", sub: "3 days before run-out" },
    { icon: Truck, label: "Out for delivery", sub: "Doorstep pharmacy" },
  ]
  return (
    <div className="w-full max-w-[260px] space-y-3">
      {steps.map(({ icon: Icon, label, sub }, i) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 + i * 0.25, duration: 0.5, ease: EASE }}
          className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7CC242]/15 text-[#4E8F1C]">
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-[#0A1630]">{label}</p>
            <p className="text-xs text-slate-500">{sub}</p>
          </div>
        </motion.div>
      ))}
      <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/80">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-500">Adherence</span>
          <span className="font-semibold text-[#0A1630]">On track</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <motion.div
            initial={{ width: 0 }}
            whileInView={{ width: "92%" }}
            viewport={{ once: true }}
            transition={{ delay: 0.8, duration: 1.2, ease: EASE }}
            className="h-full rounded-full bg-gradient-to-r from-[#0496FD] to-[#7CC242]"
          />
        </div>
      </div>
    </div>
  )
}

function VisibilityVisual() {
  const patients = [
    { name: "Cardiac · Day 3", status: "Stable", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
    { name: "Ortho · Day 6", status: "Needs review", tone: "bg-amber-50 text-amber-700 ring-amber-200" },
    { name: "Pulmonary · Day 2", status: "Escalated", tone: "bg-rose-50 text-rose-700 ring-rose-200" },
  ]
  const bars = [38, 52, 44, 61, 57, 72, 66, 80, 74, 88, 83, 92]
  return (
    <div className="grid w-full max-w-3xl gap-4 md:grid-cols-[1.2fr_1fr]">
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-semibold text-[#0A1630]">Recovery trend</p>
          <span className="text-xs text-slate-400">Last 12 days</span>
        </div>
        <div className="mt-4 flex h-28 items-end gap-1.5">
          {bars.map((h, i) => (
            <motion.span
              key={i}
              initial={{ height: 0 }}
              whileInView={{ height: `${h}%` }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 + i * 0.05, duration: 0.6, ease: EASE }}
              className="flex-1 rounded-md bg-gradient-to-t from-[#0496FD] to-[#7CC242]"
              style={{ opacity: 0.45 + (i / bars.length) * 0.55 }}
            />
          ))}
        </div>
      </div>
      <div className="space-y-2">
        {patients.map((p, i) => (
          <motion.div
            key={p.name}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 + i * 0.15, duration: 0.5, ease: EASE }}
            className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/80"
          >
            <span className="text-[13px] font-medium text-[#0A1630]">{p.name}</span>
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1", p.tone)}>{p.status}</span>
          </motion.div>
        ))}
        <div className="flex items-center gap-2 rounded-2xl bg-[#0A1630] px-4 py-3 text-[13px] font-medium text-white">
          <BellRing className="h-4 w-4 text-[#7CC242]" />
          Care team notified in real time
        </div>
      </div>
    </div>
  )
}

export function SolutionSection() {
  return (
    <section id="solution" className="relative bg-[#F7F9FC] px-6 py-28 md:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="The platform"
          title={
            <>
              A connected digital <span className="text-brand-gradient">recovery ecosystem.</span>
            </>
          }
          description="A unified platform bridging the gap between hospital discharge and full recovery through AI-driven intelligence and human intervention."
        />

        <div className="mt-16 grid gap-4 md:grid-cols-3">
          <BentoCard
            index={0}
            className="md:col-span-2"
            title="Enhanced follow-up"
            description="AI-powered daily check-ins with risk scoring to identify deteriorating patients before readmission."
          >
            <CheckInVisual />
          </BentoCard>
          <BentoCard
            index={1}
            title="Home care & pharmacy"
            description="Predictive medication refills and doorstep delivery so patients stay on their prescriptions."
          >
            <RefillVisual />
          </BentoCard>
          <BentoCard
            index={2}
            className="md:col-span-3"
            title="Real-time visibility"
            description="A clinical alert engine that triggers proactive outreach from hospital care teams the moment something changes."
          >
            <VisibilityVisual />
          </BentoCard>
        </div>
      </div>
    </section>
  )
}
