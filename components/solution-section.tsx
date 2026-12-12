"use client"

import { motion } from "framer-motion"
import {
  Activity,
  BrainCircuit,
  Check,
  ClipboardCheck,
  HeartHandshake,
  Home,
  LayoutDashboard,
  MapPin,
  Search,
  Smartphone,
  Stethoscope,
} from "lucide-react"
import { EASE, SectionHeading } from "./landing/primitives"
import { cn } from "@/lib/utils"

function BentoCard({
  className,
  badge,
  badgeTone = "live",
  title,
  description,
  index,
  children,
}: {
  className?: string
  badge: string
  badgeTone?: "live" | "next"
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
      <div className="relative flex min-h-[240px] flex-1 items-center justify-center overflow-hidden rounded-[20px] bg-gradient-to-br from-[#F2F7FF] to-[#F4FAEE] p-6">
        {children}
      </div>
      <div className="px-5 pb-5 pt-6">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
            badgeTone === "live"
              ? "bg-[#7CC242]/15 text-[#3F7A14]"
              : "bg-[#0496FD]/12 text-[#0B5CA8]"
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              badgeTone === "live" ? "bg-[#7CC242]" : "bg-[#0496FD]"
            )}
          />
          {badge}
        </span>
        <h3 className="font-display mt-3 text-xl font-semibold tracking-[-0.02em] text-[#0A1630]">{title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{description}</p>
      </div>
    </motion.article>
  )
}

/* ---------- mini UI visuals ---------- */

function DashboardCareVisual() {
  const workflow = [
    {
      icon: LayoutDashboard,
      title: "Hospital Dashboard",
      detail: "Enroll discharged patients, set check-ins & schedules",
      tag: "Staff",
    },
    {
      icon: HeartHandshake,
      title: "AlivePost Care Coordination Team",
      detail: "Reviews responses, runs follow-up calls & triages issues",
      tag: "Human Bridge",
    },
    {
      icon: Stethoscope,
      title: "Daily Doctor Report & Guidance",
      detail: "Structured recovery summary reviewed by treating doctor",
      tag: "Clinical",
    },
  ]

  return (
    <div className="w-full max-w-lg space-y-2.5">
      {workflow.map(({ icon: Icon, title, detail, tag }, i) => (
        <motion.div
          key={title}
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.25 + i * 0.18, duration: 0.5, ease: EASE }}
          className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200/80"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0A1630] text-[#7CC242]">
              <Icon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold text-[#0A1630]">{title}</p>
              <p className="text-xs text-slate-500">{detail}</p>
            </div>
          </div>
          <span className="hidden shrink-0 rounded-full bg-[#F2F7FF] px-2.5 py-0.5 text-[11px] font-medium text-[#0B2E6B] sm:inline-block">
            {tag}
          </span>
        </motion.div>
      ))}
    </div>
  )
}

function PatientAppVisual() {
  const tasks = [
    "Follow recovery plan",
    "Answer health questions",
    "Medicine & diet reminders",
    "Chat / raise a concern",
  ]
  return (
    <div className="w-full max-w-[270px] rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0496FD]/10 text-[#0496FD]">
            <Smartphone className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-[#0A1630]">Patient App</p>
            <p className="text-[11px] text-slate-500">Day 12 / 30 recovery</p>
          </div>
        </div>
        <span className="rounded-full bg-[#7CC242]/15 px-2 py-0.5 text-[10px] font-semibold text-[#3F7A14]">
          Connected
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {tasks.map((task, i) => (
          <motion.li
            key={task}
            initial={{ opacity: 0, y: 6 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.25 + i * 0.1, duration: 0.4, ease: EASE }}
            className="flex items-center gap-2.5 rounded-xl bg-[#F7F9FC] px-3 py-2 text-xs font-medium text-[#0A1630]"
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#7CC242]/20 text-[#3F7A14]">
              <Check className="h-2.5 w-2.5" strokeWidth={3} />
            </span>
            {task}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

function DiscoveryPreviewVisual() {
  return (
    <div className="grid w-full max-w-4xl gap-4 md:grid-cols-[1fr_1.35fr]">
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Condition search (preview)</p>
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F7F9FC] px-3 py-2 text-sm text-[#0A1630]">
          <Search className="h-4 w-4 text-[#0496FD]" />
          <span className="font-medium">Knee Replacement</span>
        </div>
        <div className="mt-3 space-y-2">
          {[
            { name: "City Care Hospital", city: "Delhi" },
            { name: "Wellness Hospital", city: "Noida" },
          ].map((h, i) => (
            <div
              key={h.name}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2.5 text-xs ring-1",
                i === 0 ? "bg-[#F2F7FF] ring-[#0496FD]/30" : "bg-white ring-slate-200/80"
              )}
            >
              <div>
                <p className="font-semibold text-[#0A1630]">{h.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                  <MapPin className="h-3 w-3" /> {h.city}
                </p>
              </div>
              <span className="rounded-full bg-[#7CC242]/15 px-2 py-0.5 text-[10px] font-semibold text-[#3F7A14]">
                Knee Replacement
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-[#0A1630]">
              Documented Recovery Experience · Illustrative
            </p>
            <ClipboardCheck className="h-4 w-4 text-[#7CC242]" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Condition", value: "Knee Care" },
              { label: "Follow-up", value: "30 Days" },
              { label: "Consent", value: "Verified" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-[#F7F9FC] px-2 py-2.5">
                <p className="text-xs font-semibold text-[#0A1630]">{stat.value}</p>
                <p className="text-[11px] text-slate-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 rounded-xl border border-slate-100 bg-[#F4FAEE] px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
          “My recovery was well-guided with regular follow-ups.”{" "}
          <span className="font-semibold text-[#0A1630]">— Consented Patient Story</span>
        </div>
      </div>
    </div>
  )
}

const upcomingEcosystem = [
  {
    icon: Activity,
    badge: "Upcoming · Future Development",
    title: "Connected Health Monitoring",
    description:
      "Automatic readings captured from home medical devices (BP, blood glucose, weight, temperature, SpO₂, wearables/ECG) synced directly for care teams.",
  },
  {
    icon: BrainCircuit,
    badge: "Upcoming · Future Development",
    title: "AI Proactive Recovery Intelligence",
    description:
      "Continuous trend analysis across vitals, daily check-ins, and adherence to classify patients (High Risk / At Risk / On Track) before issues escalate.",
  },
  {
    icon: Home,
    badge: "Upcoming · Future Ecosystem",
    title: "Complete Home Care Services",
    description:
      "Coordinated prescription medicine delivery, hospital-grade home medical equipment, qualified nursing support, and doctor home visits.",
  },
]

export function SolutionSection() {
  return (
    <section id="solution" className="relative bg-[#F7F9FC] px-6 py-28 md:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="The platform"
          title={
            <>
              Recovery first. <span className="text-brand-gradient">Discovery next.</span>
            </>
          }
          description="One platform with two applications and a dedicated human Care Coordination Team — turning today's structured recovery into tomorrow's trusted hospital discovery."
        />

        <div className="mt-16 grid gap-4 md:grid-cols-3">
          <BentoCard
            index={0}
            badge="Live Now · Core Platform"
            className="md:col-span-2"
            title="Hospital Dashboard & Care Coordination Team"
            description="Hospitals manage patient enrolment and daily recovery plans while AlivePost's dedicated coordination team handles follow-ups, triages concerns, and shares clear daily reports with doctors."
          >
            <DashboardCareVisual />
          </BentoCard>
          <BentoCard
            index={1}
            badge="Live Now · Patient & Family"
            title="Patient Companion App"
            description="A guided daily recovery experience with health check-in questions, medicine/exercise reminders, family access, and one-tap concern reporting."
          >
            <PatientAppVisual />
          </BentoCard>
          <BentoCard
            index={2}
            badge="Next Phase · Progressive Rollout"
            badgeTone="next"
            className="md:col-span-3"
            title="Hospital Discovery Intelligence"
            description="Built directly from documented, consented journeys inside the AlivePost Recovery Program — helping future patients find hospitals with relevant condition-wise experience."
          >
            <DiscoveryPreviewVisual />
          </BentoCard>
        </div>

        {/* Upcoming Ecosystem Roadmap */}
        <div className="mt-10 rounded-3xl border border-slate-200/80 bg-white p-6 md:p-8">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0496FD]">Expanding Ecosystem</p>
              <h3 className="font-display mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                What&apos;s rolling out next on the roadmap
              </h3>
            </div>
            <p className="max-w-md text-sm text-slate-500">
              Clearly separated from today&apos;s live hospital deployment so partners know exactly what runs in Day 1 pilots.
            </p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {upcomingEcosystem.map(({ icon: Icon, badge, title, description }) => (
              <div
                key={title}
                className="flex flex-col rounded-2xl border border-slate-200/70 bg-[#F7F9FC] p-5 transition-colors hover:border-[#0496FD]/30 hover:bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0B2E6B] shadow-sm ring-1 ring-slate-200">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
                    {badge}
                  </span>
                </div>
                <h4 className="font-display mt-4 text-lg font-semibold tracking-[-0.015em] text-[#0A1630]">{title}</h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
