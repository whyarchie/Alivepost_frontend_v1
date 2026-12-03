"use client"

import Image from "next/image"
import Link from "next/link"
import Logo from "../public/logo.png"

const columns = [
  {
    title: "Platform",
    links: [
      { name: "Enhanced follow-up", href: "/solutions" },
      { name: "Home care & pharmacy", href: "/solutions" },
      { name: "Real-time visibility", href: "/solutions" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { name: "For patients", href: "/solutions" },
      { name: "For hospitals", href: "/solutions" },
      { name: "For doctors", href: "/solutions" },
    ],
  },
  {
    title: "Company",
    links: [
      { name: "About", href: "/about" },
      { name: "Contact", href: "/contact" },
      { name: "Hospital login", href: "https://alivepost.com/login" },
    ],
  },
  {
    title: "Legal",
    links: [{ name: "Privacy policy", href: "/privacy" }],
  },
]

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-slate-200/80 bg-[#F7F9FC]">
      <div className="mx-auto max-w-6xl px-6 pb-10 pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <Image src={Logo} alt="Alivepost" className="h-14 w-auto" />
            <p className="mt-5 text-[15px] leading-relaxed text-slate-600">
              A 360° post-discharge care and retention system that automates patient follow-up using clinical AI
              workflows — while generating new revenue streams without adding staff.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((col) => (
              <div key={col.title}>
                <h4 className="text-sm font-semibold text-[#0A1630]">{col.title}</h4>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.name}>
                      <Link href={l.href} className="text-sm text-slate-500 transition-colors hover:text-[#0A1630]">
                        {l.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-sm text-slate-500 md:flex-row">
          <p>© {new Date().getFullYear()} AlivePost. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7CC242] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#7CC242]" />
            </span>
            Extending care beyond discharge
          </p>
        </div>
      </div>

      <div
        aria-hidden
        className="font-display pointer-events-none -mb-[0.22em] select-none text-center text-[22vw] font-semibold leading-none tracking-[-0.06em] text-[#0B2E6B]/[0.04]"
      >
        AlivePost
      </div>
    </footer>
  )
}
