"use client"

import { motion } from "framer-motion"
import { EASE, Eyebrow } from "./primitives"
import { cn } from "@/lib/utils"

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 24, filter: "blur(8px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { duration: 0.9, ease: EASE, delay },
})

/** Shared hero for inner marketing pages (Solutions, About, Contact). */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  eyebrow: string
  title: React.ReactNode
  description?: string
  children?: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("relative isolate overflow-hidden bg-[#F7F9FC] pb-20 pt-36 md:pb-28 md:pt-44", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="animate-aurora absolute -left-[10%] -top-[30%] h-[560px] w-[560px] rounded-full bg-[#0496FD]/20 blur-[120px]" />
        <div
          className="animate-aurora absolute -right-[10%] -top-[10%] h-[520px] w-[520px] rounded-full bg-[#7CC242]/20 blur-[120px]"
          style={{ animationDelay: "-6s" }}
        />
        <div className="bg-dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_35%,black,transparent)]" />
      </div>

      <div className="mx-auto max-w-4xl px-6 text-center">
        <motion.div {...rise(0)} className="flex justify-center">
          <Eyebrow>{eyebrow}</Eyebrow>
        </motion.div>
        <motion.h1
          {...rise(0.08)}
          className="font-display mt-7 text-[42px] font-semibold leading-[1] tracking-[-0.045em] text-[#0A1630] sm:text-6xl md:text-7xl"
        >
          {title}
        </motion.h1>
        {description && (
          <motion.p {...rise(0.16)} className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-slate-600 md:text-xl">
            {description}
          </motion.p>
        )}
        {children && (
          <motion.div {...rise(0.24)} className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {children}
          </motion.div>
        )}
      </div>
    </section>
  )
}

export const primaryButton =
  "group inline-flex items-center gap-2 rounded-full bg-[#0A1630] py-3.5 pl-6 pr-5 text-[15px] font-medium text-white shadow-[0_12px_32px_-10px_rgba(10,22,48,0.7)] transition-all hover:bg-[#0B2E6B]"

export const secondaryButton =
  "inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-6 py-3.5 text-[15px] font-medium text-[#0A1630] backdrop-blur transition-colors hover:border-slate-300 hover:bg-white"
