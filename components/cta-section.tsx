'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PulseLine, Reveal } from './landing/primitives'

export function CTASection() {
  return (
    <section className="bg-white px-4 py-24 md:px-6 md:py-32">
      <Reveal className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-[#07122A] px-6 py-20 text-center md:px-16 md:py-28">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-line-grid-dark absolute inset-0 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_100%,black,transparent)]" />
          <div className="absolute -bottom-40 left-1/2 h-[420px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#0496FD]/40 to-[#7CC242]/40 blur-[120px]" />
          <PulseLine className="absolute inset-x-0 top-1/2 h-24 w-full -translate-y-1/2 opacity-30" strokeWidth={2} />
        </div>

        <h2 className="font-display mx-auto max-w-3xl text-balance text-4xl font-semibold leading-[1.02] tracking-[-0.04em] text-white md:text-6xl">
          Ready to launch a connected recovery program at your hospital?
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-white/60">
          Start with a hands-on Demo Day and validate the full workflow through a ~20-patient, ~20-day pilot with dedicated on-ground support.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/contact"
            className="group inline-flex items-center gap-2 rounded-full bg-white py-3.5 pl-6 pr-5 text-[15px] font-medium text-[#0A1630] transition-colors hover:bg-[#EAF4FF]"
          >
            Schedule Demo Day
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/solutions#playbook"
            className="inline-flex items-center rounded-full border border-white/20 px-6 py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-white/10"
          >
            View implementation playbook
          </Link>
        </div>
      </Reveal>
    </section>
  )
}
