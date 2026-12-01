import { HeroSection } from "@/components/hero-section"
import { CapabilityMarquee } from "@/components/landing/capability-marquee"
import { ProblemsSection } from "@/components/problems-section"
import { SolutionSection } from "@/components/solution-section"
import { HowItWorks } from "@/components/landing/how-it-works"
import { ValuePropSection } from "@/components/value-prop-section"
import { FeaturesSection } from "@/components/features-section"

export default function Home() {
  return (
    <div className="relative min-h-screen bg-white">
      <HeroSection />
      <CapabilityMarquee />
      <ProblemsSection />
      <SolutionSection />
      <HowItWorks />
      <ValuePropSection />
      <FeaturesSection />
    </div>
  )
}
