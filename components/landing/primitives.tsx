"use client"

import { animate, motion, MotionConfig, useInView, type HTMLMotionProps } from "framer-motion"
import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export const EASE = [0.22, 1, 0.36, 1] as const

/** Honour the OS "reduce motion" setting for every framer animation below it. */
export function LandingMotion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}

/** Fade + rise into view once. */
export function Reveal({
  delay = 0,
  y = 24,
  className,
  children,
  ...rest
}: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE, delay }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

export function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium tracking-wide",
        dark
          ? "border-white/15 bg-white/5 text-white/80"
          : "border-[#0B2E6B]/10 bg-white/70 text-[#0B2E6B] backdrop-blur"
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#0496FD] to-[#7CC242]" />
      {children}
    </span>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  dark = false,
  align = "center",
}: {
  eyebrow: string
  title: React.ReactNode
  description?: string
  dark?: boolean
  align?: "center" | "left"
}) {
  return (
    <Reveal
      className={cn(
        "flex max-w-3xl flex-col gap-5",
        align === "center" ? "mx-auto items-center text-center" : "items-start text-left"
      )}
    >
      <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
      <h2
        className={cn(
          "font-display text-4xl font-semibold leading-[1.05] tracking-[-0.035em] md:text-5xl lg:text-[56px]",
          dark ? "text-white" : "text-[#0A1630]"
        )}
      >
        {title}
      </h2>
      {description && (
        <p className={cn("max-w-2xl text-lg leading-relaxed", dark ? "text-white/60" : "text-slate-600")}>
          {description}
        </p>
      )}
    </Reveal>
  )
}

/** Counts up to `value` the first time it scrolls into view. */
export function CountUp({
  value,
  prefix = "",
  suffix = "",
  duration = 1.6,
}: {
  value: number
  prefix?: string
  suffix?: string
  duration?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: "-60px" })
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!inView) return
    const controls = animate(0, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => setDisplay(Math.round(v)),
    })
    return () => controls.stop()
  }, [inView, value, duration])

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {display}
      {suffix}
    </span>
  )
}

/** The brand heartbeat line, drawn on when it enters the viewport. */
export function PulseLine({ className, strokeWidth = 2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 1200 120" fill="none" preserveAspectRatio="none" className={className} aria-hidden>
      <defs>
        <linearGradient id="pulse-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#0496FD" stopOpacity="0" />
          <stop offset="25%" stopColor="#0496FD" />
          <stop offset="70%" stopColor="#7CC242" />
          <stop offset="100%" stopColor="#7CC242" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path
        d="M0 70 H430 L460 70 L478 40 L500 104 L528 8 L556 112 L580 52 L600 70 H760 L780 70 L792 56 L806 82 L820 70 H1200"
        stroke="url(#pulse-grad)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 2.2, ease: "easeInOut" }}
      />
    </svg>
  )
}
