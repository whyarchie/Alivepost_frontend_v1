import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, JetBrains_Mono, Geist } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import ClickSpark from "@/components/click-spark"
import "./globals.css"
import { Footer } from "@/components/footer"
import { Navigation } from "@/components/navigation"
import { CTASection } from "@/components/cta-section"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { QueryProvider } from "@/components/query-provider"
import { Toaster } from "sonner"


const _inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
})

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
})

const _jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "AlivePost | Patient Recovery & Hospital Connectivity Platform",
  description:
    "AlivePost is a healthcare intelligence platform connecting hospital treatment with structured patient recovery today and condition-based hospital discovery next.",
  keywords: [
    "AlivePost",
    "Alivepost",
    "Patient Recovery",
    "Hospital Connectivity Platform",
    "Care Coordination",
    "Hospital Discovery Intelligence",
    "Post-discharge care",
  ],
  generator: "AlivePost",
}

export const viewport: Viewport = {
  themeColor: "#0A1630",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={geist.variable}>
      <body className={`font-sans antialiased`}>
        {/* <Navigation /> */}
        <ClickSpark
          sparkColor="#0496FD"
          sparkSize={12}
          sparkRadius={20}
          sparkCount={8}
          duration={400}
          easing="ease-out"
        >
          <QueryProvider>{children}</QueryProvider>
        </ClickSpark>
        <Toaster richColors position="top-right" />
        <Analytics />
        <SpeedInsights />
        {/* <CTASection />
        <Footer /> */}
      </body>
    </html>
  )
}
