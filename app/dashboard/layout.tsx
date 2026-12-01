import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { SiteHeader } from "@/components/site-header"

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <SidebarProvider
            style={
                {
                    "--sidebar-width": "calc(var(--spacing) * 72)",
                    "--header-height": "calc(var(--spacing) * 12)",
                } as React.CSSProperties
            }
        >
            <AppSidebar variant="inset" />
            <SidebarInset className="bg-brand-mist md:peer-data-[variant=inset]:shadow-[0_1px_3px_rgba(10,22,48,0.06)] md:peer-data-[variant=inset]:ring-1 md:peer-data-[variant=inset]:ring-border">
                <SiteHeader />
                {children}
            </SidebarInset>
        </SidebarProvider>
    )
}
