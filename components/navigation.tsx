"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { ArrowUpRight, Menu, X } from "lucide-react"
import Logo from "../public/logo.png"
import { cn } from "@/lib/utils"

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Discover", href: "/discover" },
  { label: "Solutions", href: "/solutions" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
]

const LOGIN_URL = "https://alivepost.com/login"

export function Navigation() {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => setOpen(false), [pathname])

  // Active-tab indicator: measured from the links and animated horizontally only,
  // so page scroll jumps during route changes can't throw it around.
  const activeIndex = navLinks.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
  )
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const [pill, setPill] = useState<{ x: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = linkRefs.current[activeIndex]
      setPill(el ? { x: el.offsetLeft, width: el.offsetWidth } : null)
    }
    measure()
    document.fonts?.ready.then(measure)
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [activeIndex])

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 md:px-6 md:pt-4">
      <motion.nav
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "mx-auto flex max-w-6xl items-center justify-between rounded-2xl border px-3 py-2 transition-all duration-500 md:px-4",
          scrolled || open
            ? "border-slate-200/70 bg-white/75 shadow-[0_8px_32px_-12px_rgba(11,46,107,0.18)] backdrop-blur-xl backdrop-saturate-150"
            : "border-transparent bg-transparent"
        )}
      >
        <Link href="/" className="flex shrink-0 items-center" aria-label="AlivePost home">
          <Image src={Logo} alt="AlivePost" priority className="h-10 w-auto md:h-11" />
        </Link>

        <ul className="relative hidden items-center gap-1 rounded-full border border-slate-200/70 bg-white/60 p-1 backdrop-blur lg:flex">
          {pill && (
            <motion.span
              aria-hidden
              className="absolute bottom-1 left-0 top-1 rounded-full bg-[#0A1630]"
              initial={false}
              animate={{ x: pill.x, width: pill.width }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
            />
          )}
          {navLinks.map((item, i) => {
            const active = i === activeIndex
            return (
              <li key={item.href}>
                <Link
                  ref={(el) => {
                    linkRefs.current[i] = el
                  }}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative z-10 block rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-300",
                    active ? "text-white" : "text-slate-600 hover:text-[#0A1630]"
                  )}
                >
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="hidden items-center gap-2 lg:flex">
          <a
            href={LOGIN_URL}
            className="rounded-full px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#0A1630]"
          >
            Hospital login
          </a>
          <Link
            href="/contact"
            className="group inline-flex items-center gap-1.5 rounded-full bg-[#0A1630] py-2 pl-4 pr-3 text-sm font-medium text-white shadow-[0_6px_20px_-6px_rgba(10,22,48,0.6)] transition-all hover:bg-[#0B2E6B]"
          >
            Schedule Demo Day
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <button
          type="button"
          className="rounded-xl p-2 text-[#0A1630] hover:bg-slate-100 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </motion.nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="mx-auto mt-2 max-w-6xl rounded-2xl border border-slate-200/70 bg-white/90 p-3 shadow-xl backdrop-blur-xl lg:hidden"
          >
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-xl px-4 py-3 text-base font-medium text-[#0A1630] hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3">
              <a
                href={LOGIN_URL}
                className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-medium text-[#0A1630]"
              >
                Hospital login
              </a>
              <Link
                href="/contact"
                className="rounded-xl bg-[#0A1630] px-4 py-3 text-center text-sm font-medium text-white"
              >
                Schedule Demo Day
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
