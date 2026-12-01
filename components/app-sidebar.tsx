"use client"

import * as React from "react"
import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRight, Plus, Wallet } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import { getHospitalMe } from "@/lib/api"

import { NavUser } from "@/components/nav-user"
import { NAV_GROUPS, isNavActive } from "@/components/dashboard/nav-config"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import Logo from "@/public/logo.png"
import { cn } from "@/lib/utils"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()
  const [hospitalInfo, setHospitalInfo] = useState({ name: "Hospital", userId: "" })

  useEffect(() => {
    try {
      const stored = localStorage.getItem("hospitalInfo")
      if (stored) setHospitalInfo(JSON.parse(stored))
    } catch {}
  }, [])

  // Wallet balance — same query as the Billing page, so top-ups refresh it.
  const { data: me, isLoading: balanceLoading } = useQuery({ queryKey: ["hospital-me"], queryFn: getHospitalMe })
  const balanceRupees = me?.data ? me.data.balance / 100 : null
  const perDay = me?.data?.perDayPatientCost ?? 0
  const lowBalance = balanceRupees !== null && perDay > 0 && balanceRupees < perDay * 10
  const billingActive = isNavActive(pathname, "/dashboard/billing")

  // Close the mobile drawer after navigating.
  useEffect(() => {
    if (isMobile) setOpenMobile(false)
  }, [pathname, isMobile, setOpenMobile])

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="gap-3 px-3 pt-3">
        <Link href="/dashboard" className="flex items-center px-1" aria-label="Alivepost dashboard">
          <Image src={Logo} alt="Alivepost" priority className="h-9 w-auto" />
        </Link>

        <Link
          href="/dashboard/create-patient"
          className="group flex items-center justify-center gap-2 rounded-xl bg-brand-navy px-3 py-2.5 text-sm font-medium text-white shadow-[0_8px_20px_-10px_rgba(10,22,48,0.7)] transition-colors hover:bg-brand-deep"
        >
          <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
          Enroll patient
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-1">
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.label} className="py-0.5">
            <SidebarGroupLabel className="h-7 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground/80">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => {
                  const active = isNavActive(pathname, item.url)
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        tooltip={item.title}
                        isActive={active}
                        className={cn(
                          "h-8 rounded-lg px-2.5 text-[14px] font-medium text-slate-600 transition-colors hover:bg-white hover:text-brand-navy",
                          "data-[active=true]:bg-white data-[active=true]:text-brand-navy data-[active=true]:shadow-[0_1px_3px_rgba(10,22,48,0.08)] data-[active=true]:ring-1 data-[active=true]:ring-border"
                        )}
                      >
                        <Link href={item.url}>
                          <item.icon className={cn("!h-[18px] !w-[18px]", active ? "text-brand-blue" : "text-slate-400")} />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="gap-2 px-3 pb-4">
        <Link
          href="/dashboard/billing"
          className={cn(
            "group flex items-center gap-3 rounded-xl border bg-white p-3 transition-colors hover:border-brand-blue/30",
            billingActive ? "border-brand-blue/40 ring-1 ring-brand-blue/20" : "border-border"
          )}
        >
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              lowBalance ? "bg-amber-100 text-amber-700" : "bg-brand-blue/10 text-brand-blue"
            )}
          >
            <Wallet className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              Wallet balance
              {lowBalance && <span className="rounded-full bg-amber-100 px-1.5 text-[10px] font-medium text-amber-700">Low</span>}
            </span>
            <span className="mt-0.5 block truncate text-sm font-semibold tabular-nums text-brand-navy">
              {balanceLoading
                ? "…"
                : balanceRupees === null
                  ? "Billing"
                  : `₹${balanceRupees.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
            </span>
          </span>
          <span className="flex items-center gap-0.5 text-xs font-medium text-brand-blue">
            Top up
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
        <NavUser user={{ name: hospitalInfo.name, email: hospitalInfo.userId || "Hospital account" }} />
      </SidebarFooter>
    </Sidebar>
  )
}
