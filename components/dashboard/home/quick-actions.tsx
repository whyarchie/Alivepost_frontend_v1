"use client"

import Link from "next/link"
import { ChevronRight, Microscope, Pill, Search, Stethoscope, UserRoundPlus, Zap } from "lucide-react"
import { IconTile, Panel } from "@/components/dashboard/kit"

const quickActions = [
  {
    title: "Create patient",
    description: "Register a new patient in the system",
    icon: UserRoundPlus,
    href: "/dashboard/create-patient",
    tone: "success" as const,
  },
  {
    title: "Search patient",
    description: "Look up a patient by phone number",
    icon: Search,
    href: "/dashboard/patients",
    tone: "info" as const,
  },
  {
    title: "Manage doctors",
    description: "View and add hospital doctors",
    icon: Stethoscope,
    href: "/dashboard/doctors",
    tone: "neutral" as const,
  },
  {
    title: "Medications",
    description: "Browse and add medicines",
    icon: Pill,
    href: "/dashboard/medications",
    tone: "neutral" as const,
  },
  {
    title: "Diseases",
    description: "Manage disease registry",
    icon: Microscope,
    href: "/dashboard/diseases",
    tone: "neutral" as const,
  },
]

export function QuickActionsPanel({ className }: { className?: string }) {
  return (
    <Panel title="Quick actions" description="Jump straight into common tasks" icon={Zap} className={className} bodyClassName="px-3 pb-3 md:px-3 md:pb-3">
      <ul className="flex flex-col">
        {quickActions.map((a) => (
          <li key={a.href + a.title}>
            <Link
              href={a.href}
              className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-brand-mist focus-visible:bg-brand-mist focus-visible:outline-none"
            >
              <IconTile icon={a.icon} tone={a.tone} className="h-9 w-9 [&_svg]:h-[18px] [&_svg]:w-[18px]" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-foreground">{a.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{a.description}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40 transition-all group-hover:translate-x-0.5 group-hover:text-brand-navy" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
