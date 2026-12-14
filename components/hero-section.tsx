"use client"

import { useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { motion, useScroll, useTransform } from "framer-motion"
import { Activity, ArrowRight, Check, ClipboardCheck, Stethoscope } from "lucide-react"
import { EASE, Eyebrow, PulseLine } from "./landing/primitives"

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 24, filter: "blur(8px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: 0.9, ease: EASE, delay },
})

export function HeroSection() {
  const frameRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: frameRef, offset: ["start end", "center center"] })
  const rotateX = useTransform(scrollYProgress, [0, 1], [22, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1])

  return (
    <section id="hero" className="relative isolate overflow-hidden bg-[#F7F9FC] pt-32 md:pt-40">
      {/* Background: aurora + dot grid */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="animate-aurora absolute -left-[10%] -top-[20%] h-[640px] w-[640px] rounded-full bg-[#0496FD]/20 blur-[120px]" />
        <div
          className="animate-aurora absolute -right-[10%] top-[5%] h-[560px] w-[560px] rounded-full bg-[#7CC242]/20 blur-[120px]"
          style={{ animationDelay: "-6s" }}
        />
        <div className="bg-dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_70%_55%_at_50%_30%,black,transparent)]" />
      </div>

      <div className="mx-auto max-w-6xl px-6 text-center">
        <motion.div {...rise(0)} className="flex justify-center">
          <Eyebrow>Patient Recovery &amp; Hospital Connectivity Platform</Eyebrow>
        </motion.div>

        <motion.h1
          {...rise(0.08)}
          className="font-display mx-auto mt-7 max-w-4xl text-[44px] font-semibold leading-[0.98] tracking-[-0.045em] text-[#0A1630] sm:text-6xl md:text-7xl lg:text-[84px]"
        >
          Healthcare intelligence <br className="hidden sm:block" />
          <span className="text-brand-gradient">for the entire patient journey.</span>
        </motion.h1>

        <motion.p
          {...rise(0.16)}
          className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-slate-600 md:text-xl"
        >
          AlivePost extends hospital care from treatment to complete recovery through structured follow-up and human
          care coordination — and helps patients find hospitals with documented recovery experience.
        </motion.p>

        <motion.div {...rise(0.24)} className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/contact"
            className="group inline-flex items-center gap-2 rounded-full bg-[#0A1630] py-3.5 pl-6 pr-5 text-[15px] font-medium text-white shadow-[0_12px_32px_-10px_rgba(10,22,48,0.7)] transition-all hover:bg-[#0B2E6B]"
          >
            Schedule Demo Day
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
          <Link
            href="/solutions"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-6 py-3.5 text-[15px] font-medium text-[#0A1630] backdrop-blur transition-colors hover:border-slate-300 hover:bg-white"
          >
            Explore the ecosystem
          </Link>
        </motion.div>

        <motion.ul
          {...rise(0.32)}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-600"
        >
          {["Hospital Dashboard & Patient App", "Dedicated Care Coordination", "Recovery First · Discovery Next"].map(
            (b) => (
              <li key={b} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#7CC242]" strokeWidth={3} />
                {b}
              </li>
            )
          )}
        </motion.ul>
      </div>

      {/* Heartbeat across the page */}
      <div aria-hidden className="pointer-events-none mt-10 h-20 w-full md:h-24">
        <PulseLine className="h-full w-full" strokeWidth={2.5} />
      </div>

      {/* Product frame */}
      <div className="relative mx-auto -mt-6 max-w-6xl px-4 pb-24 md:px-6 [perspective:1600px]">
        <motion.div
          ref={frameRef}
          style={{ rotateX, scale, transformOrigin: "50% 0%" }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.4 }}
          className="relative"
        >
          <div className="rounded-[28px] border border-white/60 bg-white/40 p-2 shadow-[0_40px_120px_-30px_rgba(11,46,107,0.35)] backdrop-blur-xl md:p-3">
            <div className="overflow-hidden rounded-[20px] border border-slate-200 bg-white">
              <div className="flex h-10 items-center gap-2 border-b border-slate-100 bg-slate-50/80 px-4">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="mx-auto hidden rounded-md bg-white px-16 py-1 text-[11px] text-slate-400 ring-1 ring-slate-200 sm:block">
                  app.alivepost.com/dashboard
                </span>
              </div>
              <Image
                src="/healthdashboard.png"
                alt="Alivepost care-team dashboard"
                width={1920}
                height={1080}
                priority
                className="h-auto w-full"
              />
            </div>
          </div>

          {/* Floating live cards (illustrative UI) */}
          {/* <FloatingCard className="-left-4 top-[18%] hidden md:flex lg:-left-12" delay={1.1}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Stethoscope className="h-4 w-4" />
            </span>
            <div className="text-left">
              <p className="text-[13px] font-semibold text-[#0A1630]">Care team coordinated</p>
              <p className="text-xs text-slate-500">Update triaged · doctor notified</p>
            </div>
          </FloatingCard> */}

          {/* <FloatingCard className="-right-4 top-[42%] hidden md:flex lg:-right-12" delay={1.3}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7CC242]/15 text-[#4E8F1C]">
              <ClipboardCheck className="h-4 w-4" />
            </span>
            <div className="text-left">
              <p className="text-[13px] font-semibold text-[#0A1630]">Daily report reviewed</p>
              <p className="text-xs text-slate-500">Guidance shared with patient</p>
            </div>
          </FloatingCard>

          <FloatingCard className="bottom-[8%] left-[12%] hidden lg:flex" delay={1.5}>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0496FD]/10 text-[#0496FD]">
              <Activity className="h-4 w-4" />
            </span>
            <div className="text-left">
              <p className="text-[13px] font-semibold text-[#0A1630]">Recovery check-in logged</p>
              <p className="text-xs text-slate-500">Patient App · Day 12 of 30</p>
            </div>
          </FloatingCard> */}
        </motion.div>
      </div>
    </section>
  )
}

function FloatingCard({
  children,
  className,
  delay,
}: {
  children: React.ReactNode
  className?: string
  delay: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: [0, -8, 0], scale: 1 }}
      transition={{
        opacity: { duration: 0.6, delay },
        scale: { duration: 0.6, delay },
        y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay },
      }}
      className={`absolute z-10 items-center gap-3 rounded-2xl border border-white/70 bg-white/85 py-3 pl-3 pr-5 shadow-[0_20px_50px_-20px_rgba(11,46,107,0.35)] backdrop-blur-xl ${className}`}
    >
      {children}
    </motion.div>
  )
}
