"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { toast } from "sonner"
import { ArrowRight, ArrowUpRight, Loader2, Mail, MapPin, Phone } from "lucide-react"
import { PageHero } from "@/components/landing/page-hero"
import { EASE } from "@/components/landing/primitives"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

const ADDRESS = "H-53, Sector 63, Noida, Uttar Pradesh 201301, India"

const contactMethods = [
  {
    title: "Email us",
    description: "Our friendly team is here to help.",
    details: "Abhishekcv2015@gmail.com",
    href: "mailto:abhishekcv2015@gmail.com",
    icon: Mail,
  },
  {
    title: "Call us",
    description: "Our team is here to help.",
    details: "+91 7607652500",
    href: "tel:+917607652500",
    icon: Phone,
  },
  {
    title: "Visit us",
    description: "Come say hello at our HQ.",
    details: ADDRESS,
    href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`,
    icon: MapPin,
  },
]

const fieldClass =
  "h-12 rounded-xl border-slate-200 bg-[#F7F9FC] px-4 text-[15px] shadow-none transition-colors focus-visible:border-[#0496FD] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#0496FD]/10"

export default function Contact() {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setIsSubmitting(true)

    try {
      const response = await fetch("https://formsubmit.co/abhishekcv2015@gmail.com", {
        method: "POST",
        body: new FormData(form),
      })

      if (response.ok) {
        toast.success("Message sent!", { description: "We'll get back to you as soon as possible." })
        form.reset()
      } else {
        toast.error("Something went wrong", { description: "Please try again in a moment." })
      }
    } catch {
      toast.error("Something went wrong", { description: "Please check your connection and try again." })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative bg-white">
      <PageHero
        eyebrow="Schedule Demo Day"
        title={
          <>
            Bring AlivePost to <br className="hidden sm:block" />
            <span className="text-brand-gradient">your hospital.</span>
          </>
        }
        description="Book a focused Demo Day or start a conversation about a ~20-patient, ~20-day hospital pilot with dedicated on-ground support."
        className="pb-12 md:pb-16"
      />

      <section className="relative bg-[#F7F9FC] px-4 pb-28 md:px-6 md:pb-36">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Contact methods */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.3 }}
            className="flex flex-col gap-4"
          >
            <div className="rounded-3xl bg-[#07122A] p-8 text-white">
              <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">Partner with AlivePost</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-white/60">
                Share your hospital details to schedule a live Demo Day and explore setting up a dedicated Recovery Program.
              </p>
              <div className="mt-6 flex items-center gap-2 text-sm text-white/70">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7CC242] opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#7CC242]" />
                </span>
                Quillsstroke Private Limited · Noida, India
              </div>
            </div>

            {contactMethods.map(({ title, description, details, href, icon: Icon }) => (
              <a
                key={title}
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="group flex items-start gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 transition-all duration-300 hover:border-[#0496FD]/30 hover:shadow-[0_20px_40px_-24px_rgba(11,46,107,0.3)]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2F7FF] text-[#0496FD] transition-colors group-hover:bg-[#0A1630] group-hover:text-[#7CC242]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-display block text-lg font-semibold tracking-[-0.01em] text-[#0A1630]">
                    {title}
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-500">{description}</span>
                  <span className="mt-2 block break-words text-[15px] font-medium text-[#0B2E6B]">{details}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#0A1630]" />
              </a>
            ))}
          </motion.div>

          {/* Form */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.4 }}
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(11,46,107,0.35)] md:p-10"
          >
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">Send us a message</h2>
            <p className="mt-1 text-[15px] text-slate-500">All fields are required.</p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <input type="hidden" name="_captcha" value="false" />
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="first-name" className="text-sm font-medium text-slate-700">
                    First name
                  </Label>
                  <Input id="first-name" name="First Name" placeholder="John" autoComplete="given-name" className={fieldClass} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last-name" className="text-sm font-medium text-slate-700">
                    Last name
                  </Label>
                  <Input id="last-name" name="Last Name" placeholder="Doe" autoComplete="family-name" className={fieldClass} required />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-slate-700">
                  Email address
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  autoComplete="email"
                  className={fieldClass}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hospital" className="text-sm font-medium text-slate-700">
                  Hospital / Organization
                </Label>
                <Input id="hospital" name="Hospital" placeholder="City Care Hospital" className={fieldClass} required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject" className="text-sm font-medium text-slate-700">
                  Topic
                </Label>
                <Input
                  id="subject"
                  name="_subject"
                  placeholder="Schedule Demo Day / 20-patient pilot / General inquiry"
                  className={fieldClass}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message" className="text-sm font-medium text-slate-700">
                  Message
                </Label>
                <Textarea
                  id="message"
                  name="message"
                  placeholder="Tell us about your hospital, departments, and what you'd like to explore…"
                  className={`${fieldClass} h-auto min-h-[160px] resize-y py-3`}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="group mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0A1630] px-6 py-4 text-[15px] font-medium text-white shadow-[0_12px_32px_-10px_rgba(10,22,48,0.7)] transition-all hover:bg-[#0B2E6B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending…
                  </>
                ) : (
                  <>
                    Send message
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
