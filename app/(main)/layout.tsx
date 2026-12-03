import { Footer } from "@/components/footer"
import { Navigation } from "@/components/navigation"
import { CTASection } from "@/components/cta-section"
import { LandingMotion } from "@/components/landing/primitives"
import { LenisProvider } from "@/components/lenis-provider"

export default function MainLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    return (
        // Smooth scrolling is a marketing-site nicety only. It hijacks wheel events,
        // which breaks nested scroll areas (dashboard chat panes, sidebar, dialogs).
        <LenisProvider>
            <LandingMotion>
                <div className="flex flex-col min-h-screen">
                    <Navigation />
                    <main className="flex-1">
                        {children}
                    </main>
                    <CTASection />
                    <Footer />
                </div>
            </LandingMotion>
        </LenisProvider>
    )
}
