"use client"

import Image, { type StaticImageData } from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, BrainCircuit, Globe2, HeartHandshake, ShieldCheck, Stethoscope, Users } from "lucide-react"
import { PageHero, primaryButton } from "@/components/landing/page-hero"
import { EASE, Reveal, SectionHeading } from "@/components/landing/primitives"
import { cn } from "@/lib/utils"
import about1 from "@/public/about1.jpg"
import about2 from "@/public/about2.jpg"
import about3 from "@/public/about3.avif"
import about4 from "@/public/about4.jpg"

const values = [
  {
    icon: Users,
    title: "Recovery-first",
    description: "Every patient deserves structured guidance, daily follow-up, and hospital connection until recovery is complete.",
  },
  {
    icon: BrainCircuit,
    title: "Evidence-led intelligence",
    description: "Turning documented, consented recovery journeys into condition-specific hospital insights.",
  },
  {
    icon: Stethoscope,
    title: "Clinical alignment",
    description: "Reviewed alongside doctors and hospital care teams so workflows stay safe, practical, and accountable.",
  },
  {
    icon: HeartHandshake,
    title: "Human coordination",
    description: "Technology works best paired with a dedicated Care Coordination Team connecting patients and doctors.",
  },
  {
    icon: ShieldCheck,
    title: "Consent & privacy",
    description: "Recovery records and patient stories inform discovery only with explicit patient consent and encryption.",
  },
  {
    icon: Globe2,
    title: "India first, global ambition",
    description: "Starting with Indian hospitals and regional workflows while building an intelligence layer designed to scale globally.",
  },
]

// Add a photo by placing it in /public/team and setting `image` (e.g. "/team/abhishek.jpg").
const team: { name: string; role: string; image?: string }[] = [
  { name: "Abhishek Kumar", role: "Founder & CEO" },
  { name: "Shivam Singh", role: "CTO" },
]

const roadmapPhases = [
  {
    phase: "Phase 01",
    title: "India Foundation",
    summary: "Establish hospital partnerships, deploy the Recovery Program on-site, and validate clinical workflows.",
  },
  {
    phase: "Phase 02",
    title: "Healthcare Intelligence",
    summary: "Standardize recovery measurements across conditions and introduce discovery progressively with validated evidence.",
  },
  {
    phase: "Phase 03",
    title: "India Expansion",
    summary: "Expand hospital networks, enrolled patients, and medical conditions across regions in India.",
  },
  {
    phase: "Phase 04",
    title: "Global Expansion",
    summary: "Adapt to international clinical workflows and build condition-specific recovery intelligence worldwide.",
  },
]

const impactItems: { title: string; description: string; image: StaticImageData; alt: string; className: string }[] = [
  {
    title: "Grounded in healthcare research",
    description: "Shaped through doctor interviews, patient surveys, and on-ground hospital workflow visits.",
    image: about1,
    alt: "Patient recovery consultation",
    className: "md:col-span-2",
  },
  {
    title: "Clinically guided workflows",
    description: "Recovery protocols and daily follow-up check-ins reviewed with clinical experts.",
    image: about2,
    alt: "Clinical workflow review",
    className: "md:col-span-1",
  },
  {
    title: "Hospital MoUs & pilots",
    description: "Validated inside real hospital settings with dedicated on-site Recovery Departments.",
    image: about3,
    alt: "Hospital partnership and operations",
    className: "md:col-span-1",
  },
  {
    title: "Structured doctor visibility",
    description: "Triaged patient updates converted into clear daily reports and actionable guidance.",
    image: about4,
    alt: "Medical team reviewing recovery updates",
    className: "md:col-span-2",
  },
]

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export default function About() {
  return (
    <div className="relative bg-white">
      <PageHero
        eyebrow="About AlivePost"
        title={
          <>
            Recovery first. <br className="hidden sm:block" />
            <span className="text-brand-gradient">Discovery next.</span>
          </>
        }
        description="AlivePost is a healthcare intelligence platform operated by Quillsstroke Private Limited that extends hospital care from treatment to complete recovery — and turns documented journeys into condition-based hospital discovery."
      >
        <Link href="/contact" className={primaryButton}>
          Schedule Demo Day
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </PageHero>

      {/* Mission statement */}
      <section className="px-6 py-28 md:py-36">
        <Reveal className="mx-auto max-w-5xl">
          <p className="font-display text-3xl font-medium leading-[1.2] tracking-[-0.03em] text-[#0A1630] md:text-5xl">
            The experiences of today&apos;s recovering patients{" "}
            <span className="text-slate-400">
              help tomorrow&apos;s patients choose the right hospital — when recovery support and documented hospital
              experience work together as one connected ecosystem.
            </span>
          </p>
          <p className="mt-8 text-sm text-slate-500">
            Quillsstroke Private Limited · CIN: U32901UP2024PTC202225 · Sector 63, Noida, Uttar Pradesh, India
          </p>
        </Reveal>
      </section>

      {/* Credibility in action */}
      <section className="bg-[#F7F9FC] px-6 py-28 md:py-36">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Foundations of credibility"
            title="Built on healthcare understanding. Strengthened in real hospitals."
            description="From stakeholder research and clinical review to live hospital pilots and measured patient follow-up."
          />
          <div className="mt-16 grid gap-4 md:grid-cols-3 md:auto-rows-[340px]">
            {impactItems.map((item, i) => (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.8, ease: EASE, delay: (i % 2) * 0.1 }}
                className={cn(
                  "group relative isolate min-h-[300px] overflow-hidden rounded-3xl bg-[#0A1630]",
                  item.className
                )}
              >
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  placeholder={item.image.blurDataURL ? "blur" : "empty"}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 66vw, 800px"
                  className="-z-10 object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#07122A]/90 via-[#07122A]/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                  <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] text-white">{item.title}</h3>
                  <p className="mt-2 max-w-md text-[15px] leading-relaxed text-white/75">{item.description}</p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="px-6 py-28 md:py-36">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="What we believe"
            title="Our core values."
            description="The principles that drive us to build a better healthcare ecosystem every single day."
          />
          <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-200/80 sm:grid-cols-2 lg:grid-cols-3">
            {values.map(({ icon: Icon, title, description }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6, delay: (i % 3) * 0.08 }}
                className="group bg-white p-8 transition-colors duration-300 hover:bg-[#F7F9FC]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F2F7FF] text-[#0496FD] transition-colors group-hover:bg-[#0A1630] group-hover:text-[#7CC242]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-sm font-medium text-slate-300">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="font-display mt-6 text-xl font-semibold tracking-[-0.02em] text-[#0A1630]">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Strategic Roadmap */}
      <section className="bg-[#F7F9FC] px-6 py-28 md:py-36">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Strategic direction"
            title="India first. Global ambition."
            description="Build both recovery and discovery. Validate through recovery. Scale through documented healthcare intelligence."
          />
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {roadmapPhases.map((step, i) => (
              <motion.div
                key={step.phase}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6, ease: EASE, delay: i * 0.08 }}
                className="rounded-3xl border border-slate-200/80 bg-white p-6"
              >
                <span className="inline-flex rounded-full bg-[#F2F7FF] px-3 py-1 text-xs font-semibold text-[#0B2E6B]">
                  {step.phase}
                </span>
                <h3 className="font-display mt-4 text-xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.summary}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="relative isolate overflow-hidden bg-[#07122A] px-6 py-28 md:py-36">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-line-grid-dark absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,black,transparent)]" />
          <div className="absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7CC242]/20 blur-[140px]" />
        </div>
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            dark
            eyebrow="The team"
            title="Meet the leadership behind AlivePost."
            description="Building a connected patient recovery and healthcare intelligence ecosystem with hospitals across India."
          />
          <div className="mx-auto mt-16 grid max-w-3xl gap-4 sm:grid-cols-2">
            {team.map((member, i) => (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.7, ease: EASE, delay: i * 0.12 }}
                className="group flex items-center gap-5 rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur transition-colors hover:bg-white/[0.07]"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0496FD] to-[#7CC242]">
                  {member.image ? (
                    <Image src={member.image} alt={member.name} fill sizes="80px" className="object-cover" />
                  ) : (
                    <span className="font-display flex h-full w-full items-center justify-center text-2xl font-semibold text-white">
                      {initials(member.name)}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-white">{member.name}</h3>
                  <p className="mt-1 text-[15px] text-[#7CC242]">{member.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
