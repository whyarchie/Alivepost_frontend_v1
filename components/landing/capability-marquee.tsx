"use client"

import { Activity, BellRing, Brain, HeartHandshake, LayoutDashboard, Pill, ShieldCheck, Stethoscope } from "lucide-react"

const items = [
  { icon: Brain, label: "AI risk scoring" },
  { icon: Activity, label: "Daily check-ins" },
  { icon: Pill, label: "Predictive refills" },
  { icon: BellRing, label: "Clinical alert engine" },
  { icon: HeartHandshake, label: "Family engagement" },
  { icon: LayoutDashboard, label: "Care-team dashboards" },
  { icon: Stethoscope, label: "Protocol-driven care" },
  { icon: ShieldCheck, label: "HIPAA compliant" },
]

export function CapabilityMarquee() {
  return (
    <section aria-label="Platform capabilities" className="relative border-y border-slate-200/70 bg-white py-6">
      <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="animate-marquee-slow flex shrink-0 items-center gap-12 pr-12">
          {[...items, ...items].map(({ icon: Icon, label }, i) => (
            <span
              key={i}
              aria-hidden={i >= items.length}
              className="flex shrink-0 items-center gap-2.5 text-[15px] font-medium text-slate-500"
            >
              <Icon className="h-4 w-4 text-[#0496FD]" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
