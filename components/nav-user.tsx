"use client"

import { ChevronsUpDown, LifeBuoy, LogOut, Wallet } from "lucide-react"
import Link from "next/link"
import { HELP_URL } from "@/components/dashboard/nav-config"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar"
import { InitialsAvatar } from "@/components/dashboard/kit"
import { toast } from "sonner"

export function NavUser({ user }: { user: { name: string; email: string } }) {
  const { isMobile } = useSidebar()

  function handleLogout() {
    localStorage.removeItem("hospitalInfo")
    toast.success("Logged out successfully")
    // Middleware deletes the auth cookie when it sees ?logout
    window.location.href = "/login?logout=1"
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="rounded-xl hover:bg-white data-[state=open]:bg-white data-[state=open]:ring-1 data-[state=open]:ring-border"
            >
              <InitialsAvatar name={user.name} className="h-8 w-8 rounded-lg" />
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium text-brand-navy">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={8}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2.5 px-2 py-2 text-left text-sm">
                <InitialsAvatar name={user.name} className="h-8 w-8 rounded-lg" />
                <div className="grid flex-1 leading-tight">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard/billing">
                <Wallet className="h-4 w-4" />
                Billing &amp; wallet
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={HELP_URL} target="_blank" rel="noopener noreferrer">
                <LifeBuoy className="h-4 w-4" />
                Help &amp; user guide
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:bg-red-50 focus:text-red-600">
              <LogOut className="h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
