"use client"

import {
  Activity,
  Building2,
  ClipboardList,
  Headset,
  HeartPulse,
  LayoutDashboard,
  Search,
  ShieldCheck,
  Smartphone,
} from "lucide-react"

const items = [
  { icon: LayoutDashboard, label: "Hospital Dashboard" },
  { icon: Smartphone, label: "Patient Companion App" },
  { icon: Headset, label: "Care Coordination Team" },
  { icon: ClipboardList, label: "Daily Recovery Reports" },
  { icon: Building2, label: "On-Site Recovery Department" },
  { icon: Activity, label: "Connected Health Devices (Upcoming)" },
  { icon: HeartPulse, label: "AI Recovery Intelligence (Upcoming)" },
  { icon: Search, label: "Hospital Discovery (Next Phase)" },
  { icon: ShieldCheck, label: "Consent-Protected Evidence" },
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
