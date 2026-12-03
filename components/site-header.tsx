"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRight, Plus } from "lucide-react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { navItemFor } from "@/components/dashboard/nav-config"

export function SiteHeader() {
  const pathname = usePathname()
  const item = navItemFor(pathname)
  const isNested = item && pathname !== item.url
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date())

  return (
    <header className="sticky top-0 z-20 flex h-(--header-height) shrink-0 items-center gap-2 rounded-t-xl border-b border-border bg-white/85 backdrop-blur-md transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-2 px-4 md:px-6">
        <SidebarTrigger className="-ml-1.5 text-slate-500 hover:text-brand-navy" />
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-5" />
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
          <Link href="/dashboard" className="text-muted-foreground transition-colors hover:text-brand-navy">
            Alivepost
          </Link>
          {item && item.url !== "/dashboard" && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
              {isNested ? (
                <Link href={item.url} className="text-muted-foreground transition-colors hover:text-brand-navy">
                  {item.title}
                </Link>
              ) : (
                <span className="truncate font-medium text-brand-navy">{item.title}</span>
              )}
            </>
          )}
          {item?.url === "/dashboard" && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
              <span className="font-medium text-brand-navy">Overview</span>
            </>
          )}
          {isNested && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
              <span className="truncate font-medium text-brand-navy">Details</span>
            </>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground lg:inline" suppressHydrationWarning>
            {today}
          </span>
          {pathname !== "/dashboard/create-patient" && (
            <Link
              href="/dashboard/create-patient"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-navy px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-brand-deep md:hidden"
            >
              <Plus className="h-4 w-4" /> Enroll
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
