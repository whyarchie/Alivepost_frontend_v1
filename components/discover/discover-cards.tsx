"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  Check,
  IndianRupee,
  Languages,
  MapPin,
  Phone,
  Stethoscope,
} from "lucide-react"

import { EASE } from "@/components/landing/primitives"
import type { DiscoverDoctorItem, DiscoverHospitalItem } from "@/lib/api"

export function formatMatchPercent(similarity: number): number {
  return Math.max(0, Math.min(100, Math.round(similarity * 100)))
}

export function HospitalResultCard({
  hospital,
  index,
}: {
  hospital: DiscoverHospitalItem
  index: number
}) {
  const pct = formatMatchPercent(hospital.similarity)

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE, delay: index * 0.05 }}
      className="group flex w-full min-w-0 flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-200 hover:border-zinc-300 hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.12)]"
    >
      <div className="min-w-0 space-y-3.5">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {hospital.logoUrl ? (
              <img
                src={hospital.logoUrl}
                alt={hospital.name}
                className="h-10 w-10 shrink-0 rounded-xl border border-zinc-200/80 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white">
                <Building2 className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-1 text-[15px] font-semibold tracking-tight text-zinc-950">
                {hospital.name}
              </h3>
              <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-zinc-500">
                <MapPin className="h-3 w-3 shrink-0 text-zinc-400" />
                <span className="truncate">{hospital.address}</span>
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-zinc-700">
            {pct}% match
          </span>
        </div>

        <p className="break-words text-[13px] leading-relaxed text-zinc-600">
          {hospital.reason}
        </p>

        {hospital.curedConditions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {hospital.curedConditions.slice(0, 3).map((cond) => (
              <span
                key={cond.name}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700"
              >
                <Check className="h-3 w-3 text-emerald-600" />
                {cond.name} · {cond.curedCount} cured
              </span>
            ))}
          </div>
        )}

        {hospital.matchedBlogs.length > 0 && (
          <div className="space-y-1.5 pt-0.5">
            {hospital.matchedBlogs.slice(0, 2).map((blog) => (
              <Link
                key={blog.id}
                href={`/blog/${blog.slug}`}
                className="group/blog flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2 text-xs transition-colors hover:border-zinc-300 hover:bg-zinc-100/70"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-zinc-400 group-hover/blog:text-zinc-700" />
                  <span className="truncate font-medium text-zinc-800">
                    {blog.title}
                  </span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform group-hover/blog:-translate-y-0.5 group-hover/blog:translate-x-0.5 group-hover/blog:text-zinc-900" />
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
          <Phone className="h-3 w-3 text-zinc-400" />
          {hospital.helplineNumber}
        </span>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/hospital/${encodeURIComponent(hospital.userId)}`}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            Profile
          </Link>
          <Link
            href={`/hospital/${encodeURIComponent(hospital.userId)}/book`}
            className="rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Book visit
          </Link>
        </div>
      </div>
    </motion.article>
  )
}

export function DoctorResultCard({
  doctor,
  index,
}: {
  doctor: DiscoverDoctorItem
  index: number
}) {
  const primaryHospital = doctor.hospitals[0]
  const pct = formatMatchPercent(doctor.similarity)

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE, delay: index * 0.05 }}
      className="group flex w-full min-w-0 flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-200 hover:border-zinc-300 hover:shadow-[0_8px_24px_-12px_rgba(0,0,0,0.12)]"
    >
      <div className="min-w-0 space-y-3.5">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {doctor.profileImage ? (
              <img
                src={doctor.profileImage}
                alt={doctor.name}
                className="h-10 w-10 shrink-0 rounded-xl border border-zinc-200/80 object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white">
                <Stethoscope className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-1 text-[15px] font-semibold tracking-tight text-zinc-950">
                {doctor.name}
              </h3>
              <p className="mt-0.5 truncate text-xs text-zinc-500">
                {doctor.specialization.name} · {doctor.yoe} yrs
                {primaryHospital ? ` · ${primaryHospital.name}` : ""}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-zinc-700">
            {pct}% match
          </span>
        </div>

        <p className="break-words text-[13px] leading-relaxed text-zinc-600">
          {doctor.reason}
        </p>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-600">
          {typeof doctor.consultationFee === "number" && (
            <span className="inline-flex items-center gap-0.5 rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 font-medium text-zinc-900">
              <IndianRupee className="h-3 w-3 text-zinc-500" />
              {doctor.consultationFee}
            </span>
          )}
          {doctor.languages.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5">
              <Languages className="h-3 w-3 text-zinc-400" />
              {doctor.languages.join(", ")}
            </span>
          )}
          {doctor.curedConditions.slice(0, 2).map((cond) => (
            <span
              key={cond.name}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 font-medium text-zinc-700"
            >
              <Check className="h-3 w-3 text-emerald-600" />
              {cond.name} · {cond.curedCount} cured
            </span>
          ))}
        </div>

        {doctor.matchedBlogs.length > 0 && (
          <div className="space-y-1.5 pt-0.5">
            {doctor.matchedBlogs.slice(0, 2).map((blog) => (
              <Link
                key={blog.id}
                href={`/blog/${blog.slug}`}
                className="group/blog flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3 py-2 text-xs transition-colors hover:border-zinc-300 hover:bg-zinc-100/70"
              >
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-zinc-400 group-hover/blog:text-zinc-700" />
                  <span className="truncate font-medium text-zinc-800">
                    {blog.title}
                  </span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform group-hover/blog:-translate-y-0.5 group-hover/blog:translate-x-0.5 group-hover/blog:text-zinc-900" />
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
        <span className="text-[11px] text-zinc-400">@{doctor.username}</span>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/doctor/${encodeURIComponent(doctor.username)}`}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            Profile
          </Link>
          <Link
            href={`/doctor/${encodeURIComponent(doctor.username)}/book`}
            className="rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Book visit
          </Link>
        </div>
      </div>
    </motion.article>
  )
}
