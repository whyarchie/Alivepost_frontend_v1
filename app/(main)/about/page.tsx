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
    title: "Patient-first",
    description: "Every decision we make is rooted in improving patient outcomes and standardizing care.",
  },
  {
    icon: BrainCircuit,
    title: "Innovation-driven",
    description: "We leverage cutting-edge AI and data analytics to anticipate needs before they become emergencies.",
  },
  {
    icon: Stethoscope,
    title: "Clinical accuracy",
    description: "Built alongside medical professionals to ensure our protocols meet the highest standards of care.",
  },
  {
    icon: HeartHandshake,
    title: "Continuous empathy",
    description: "Technology is our tool, but empathy is our guide. We care deeply about the recovery journey.",
  },
  {
    icon: ShieldCheck,
    title: "Security & trust",
    description: "We adhere strictly to data privacy and security, keeping patient data safe and compliant.",
  },
  {
    icon: Globe2,
    title: "Accessibility",
    description: "Making high-quality post-discharge care available to everyone, everywhere.",
  },
]

// Add a photo by placing it in /public/team and setting `image` (e.g. "/team/abhishek.jpg").
const team: { name: string; role: string; image?: string }[] = [
  { name: "Abhishek Kumar", role: "Founder & CEO" },
  { name: "Shivam Singh", role: "CTO" },
]

const impactItems: { title: string; description: string; image: StaticImageData; alt: string; className: string }[] = [
  {
    title: "Patients monitored",
    description: "Continuously tracked after discharge, reducing readmission rates by 30%.",
    image: about1,
    alt: "Patient being monitored after discharge",
    className: "md:col-span-2",
  },
  {
    title: "24/7 AI assistance",
    description: "Our AI systems process health queries round the clock.",
    image: about2,
    alt: "AI assistance",
    className: "md:col-span-1",
  },
  {
    title: "Zero setup cost",
    description: "Hospitals embed our solution directly into their workflow.",
    image: about3,
    alt: "Hospital workflow",
    className: "md:col-span-1",
  },
  {
    title: "Real-time alerts",
    description: "Detecting anomalies instantly and routing alerts to the right medical staff.",
    image: about4,
    alt: "Medical staff receiving alerts",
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
        eyebrow="About Alivepost"
        title={
          <>
            Revolutionizing <br className="hidden sm:block" />
            <span className="text-brand-gradient">post-discharge care.</span>
          </>
        }
        description="At Alivepost, our mission is to ensure that no patient feels abandoned after leaving the hospital. We bridge the gap between hospital and home, delivering continuous, AI-driven care that saves lives and reduces medical burdens."
      >
        <Link href="/contact" className={primaryButton}>
          Join the revolution
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </PageHero>

      {/* Mission statement */}
      <section className="px-6 py-28 md:py-36">
        <Reveal className="mx-auto max-w-5xl">
          <p className="font-display text-3xl font-medium leading-[1.2] tracking-[-0.03em] text-[#0A1630] md:text-5xl">
            Discharge shouldn&apos;t be the end of care.{" "}
            <span className="text-slate-400">
              We built Alivepost so every patient goes home with a plan, a daily touchpoint, and a care team that knows
              the moment something changes.
            </span>
          </p>
        </Reveal>
      </section>

      {/* Impact */}
      <section className="bg-[#F7F9FC] px-6 py-28 md:py-36">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Our impact"
            title="Making a concrete difference."
            description="The numbers speak for themselves. We are transforming the healthcare landscape."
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
            title="Meet the people behind Alivepost."
            description="The passionate minds working together to reshape healthcare."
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
