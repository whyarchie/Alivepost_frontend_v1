"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  GraduationCap,
  HeartPulse,
  IndianRupee,
  Languages,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getPublicDoctorProfile } from "@/lib/api"

function formatEducationLabel(degree: string): string {
  switch (degree) {
    case "PHD":
      return "Ph.D."
    case "FELLOWSHIP":
      return "Fellowship"
    case "DIPLOMA":
      return "Diploma"
    case "OTHER":
      return "Other"
    default:
      return degree
  }
}

function formatGenderLabel(gender: "MALE" | "FEMALE" | "OTHER"): string {
  if (gender === "MALE") return "Male"
  if (gender === "FEMALE") return "Female"
  return "Other"
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^dr\.?\s+/i, "").trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "DR"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return ""
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export default function PublicDoctorProfilePage() {
  const params = useParams<{ username: string }>()
  const username = params?.username ? decodeURIComponent(params.username) : ""

  const query = useQuery({
    queryKey: ["public-doctor-profile", username],
    queryFn: () => getPublicDoctorProfile(username),
    enabled: Boolean(username),
  })

  const doctor = query.data?.data

  if (query.isLoading) {
    return (
      <div className="bg-[#F7F9FC] pb-24 pt-32 md:pt-40">
        <div className="mx-auto max-w-5xl space-y-6 px-4 md:px-6">
          <Skeleton className="h-56 w-full rounded-3xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      </div>
    )
  }

  if (query.isError || !doctor) {
    const errorMessage =
      query.error instanceof Error ? query.error.message : ""
    const isNotFound =
      !errorMessage ||
      /not found|invalid doctor/i.test(errorMessage)

    return (
      <div className="bg-[#F7F9FC] pb-28 pt-36 md:pt-44">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <Stethoscope className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#0A1630]">
            {isNotFound
              ? "Doctor profile not found"
              : "Could not load doctor profile"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isNotFound ? (
              <>
                We couldn&apos;t find a verified doctor profile for{" "}
                <span className="font-medium text-[#0A1630]">
                  @{username || "unknown"}
                </span>
                .
              </>
            ) : (
              errorMessage
            )}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/blog">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Browse clinical journal
              </Link>
            </Button>
            <Button asChild className="rounded-full bg-[#0A1630] hover:bg-[#0B2E6B]">
              <Link href="/">Back to home</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const statCards = [
    {
      label: "Clinical Experience",
      value: `${doctor.yoe} ${doctor.yoe === 1 ? "year" : "years"}`,
      sub: "Active medical practice",
      icon: Award,
      tone: "bg-[#EEF4FF] text-[#0496FD]",
    },
    {
      label: "Conditions Cured",
      value: String(doctor.stats.uniqueConditionsCured),
      sub: "Distinct medical conditions recovered",
      icon: HeartPulse,
      tone: "bg-[#F1F8E9] text-[#5FA329]",
    },
    {
      label: "Successful Recoveries",
      value: String(doctor.stats.totalCuredCases),
      sub: "Anonymized recovery outcomes",
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Total Cases Managed",
      value: String(doctor.stats.totalCasesTreated),
      sub: `Across ${doctor.stats.uniqueConditionsTreated} ${
        doctor.stats.uniqueConditionsTreated === 1 ? "condition" : "conditions"
      }`,
      icon: Stethoscope,
      tone: "bg-slate-100 text-[#0A1630]",
    },
  ]

  return (
    <div className="bg-white">
      {/* Header / Doctor Identity Card */}
      <header className="relative overflow-hidden border-b border-slate-200/70 bg-[#F7F9FC] pb-14 pt-32 md:pb-16 md:pt-38">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_20%,black,transparent)]" />
        </div>

        <div className="mx-auto max-w-5xl px-4 md:px-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_20px_50px_-32px_rgba(10,22,48,0.28)] md:p-10">
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0A1630] via-[#0B2E6B] to-[#0496FD] font-display text-2xl font-semibold text-white shadow-md md:h-24 md:w-24 md:text-3xl">
                  {getInitials(doctor.name)}
                </div>

                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FF] px-3 py-1 text-xs font-semibold text-[#0B2E6B]">
                      <Stethoscope className="h-3.5 w-3.5 text-[#0496FD]" />
                      {doctor.specialization.name}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                      <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Reg. {doctor.registrationNumber}
                    </span>
                  </div>

                  <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[#0A1630] md:text-4xl">
                    {doctor.name}
                  </h1>

                  <p className="text-sm font-medium text-slate-500">
                    @{doctor.username} ·{" "}
                    <span className="text-[#0A1630]">
                      {doctor.yoe} {doctor.yoe === 1 ? "year" : "years"} of
                      experience
                    </span>
                  </p>
                </div>
              </div>

              {doctor.consultationFee !== null && (
                <div className="shrink-0 rounded-2xl border border-slate-200 bg-[#F7F9FC] px-5 py-3.5 text-left md:text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Consultation Fee
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 font-display text-2xl font-semibold text-[#0A1630]">
                    <IndianRupee className="h-5 w-5 text-[#0496FD]" />
                    {doctor.consultationFee.toLocaleString("en-IN")}
                  </p>
                </div>
              )}
            </div>

            {doctor.about && (
              <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-slate-600 md:text-base">
                {doctor.about}
              </p>
            )}

            {doctor.specialization.description && (
              <p className="mt-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">
                  Specialty focus:
                </span>{" "}
                {doctor.specialization.description}
              </p>
            )}

            {/* Profile metadata pills */}
            <div className="mt-7 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0A1630]">
                  <GraduationCap className="h-4 w-4 text-[#0496FD]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Education
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#0A1630]">
                    {doctor.education.length > 0
                      ? doctor.education.map(formatEducationLabel).join(", ")
                      : "Verified medical degree"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0A1630]">
                  <Languages className="h-4 w-4 text-[#7CC242]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Languages
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#0A1630]">
                    {doctor.languages.length > 0
                      ? doctor.languages.join(", ")
                      : "Not specified"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0A1630]">
                  <UserRound className="h-4 w-4 text-[#0496FD]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Gender
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#0A1630]">
                    {formatGenderLabel(doctor.gender)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0A1630]">
                  <Phone className="h-4 w-4 text-[#7CC242]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Contact
                  </p>
                  <p className="mt-0.5 truncate text-sm font-medium text-[#0A1630]">
                    {doctor.contactNumber}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    <Mail className="mr-1 inline h-3 w-3 text-slate-400" />
                    {doctor.contactEmail}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <section className="bg-[#F7F9FC] px-4 py-12 md:px-6 md:py-16">
        <div className="mx-auto max-w-5xl space-y-12">
          {/* Experience & Outcome Stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-400">
                      {card.label}
                    </span>
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="font-display mt-3 text-2xl font-semibold text-[#0A1630]">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
                </div>
              )
            })}
          </div>

          {/* Medical Conditions Helped to Cure */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#5FA329]">
                  <HeartPulse className="h-4 w-4" />
                  Clinical Track Record
                </div>
                <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                  Medical Conditions Helped to Cure
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Conditions where {doctor.name} has guided patients to recovery.
                </p>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F7F9FC] px-3 py-1.5 text-xs font-medium text-slate-600">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0496FD]" />
                Aggregated outcomes · No patient details disclosed
              </span>
            </div>

            {doctor.curedConditions.length === 0 ? (
              <div className="py-10 text-center">
                <HeartPulse className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-[#0A1630]">
                  No recovered condition milestones recorded yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Anonymized recovery statistics will appear here as cases reach
                  recovery.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {doctor.curedConditions.map((condition) => (
                  <div
                    key={condition.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#F7F9FC]/70 p-5 transition-colors hover:border-[#7CC242]/60"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-lg font-semibold text-[#0A1630]">
                          {condition.name}
                        </h3>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                            condition.type === "CHRONIC"
                              ? "bg-amber-50 text-amber-800 border border-amber-200/70"
                              : "bg-sky-50 text-sky-800 border border-sky-200/70"
                          }`}
                        >
                          {condition.type === "CHRONIC" ? "Chronic" : "Acute"}
                        </span>
                      </div>

                      {condition.description && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {condition.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#356812]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#5FA329]" />
                        {condition.curedCount}{" "}
                        {condition.curedCount === 1
                          ? "recovery achieved"
                          : "recoveries achieved"}
                      </span>

                      <Link
                        href={`/blog?diseaseId=${condition.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0496FD] hover:underline"
                      >
                        Related guides
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Additional conditions managed (if any beyond curedConditions) */}
            {doctor.treatedConditions.length > doctor.curedConditions.length && (
              <div className="mt-8 border-t border-slate-100 pt-6">
                <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
                  All Conditions Under Care
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {doctor.treatedConditions.map((condition) => (
                    <Link
                      key={condition.id}
                      href={`/blog?diseaseId=${condition.id}`}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0A1630] transition-colors hover:border-[#0496FD]/50 hover:bg-[#EEF4FF]/40"
                    >
                      <span>{condition.name}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] tabular-nums text-slate-600">
                        {condition.curedCount > 0
                          ? `${condition.curedCount} cured · ${condition.totalCount} total`
                          : `${condition.totalCount} managed`}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Affiliated Hospitals */}
          {doctor.hospitals.length > 0 && (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#0496FD]">
                <Building2 className="h-4 w-4" />
                Practice Locations
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                Affiliated Hospitals
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {doctor.hospitals.map((hospital) => (
                  <div
                    key={hospital.id}
                    className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-[#F7F9FC]/60 p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7CC242]/15 text-[#4E8F1C]">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0A1630]">
                        {hospital.name}
                      </p>
                      <p className="mt-1 flex items-start gap-1 text-xs text-slate-600">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{hospital.address}</span>
                      </p>
                      {hospital.helplineNumber && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                          <Phone className="h-3 w-3 text-slate-400" />
                          Helpline: {hospital.helplineNumber}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Published Articles by this Doctor */}
          {doctor.blogPosts.length > 0 && (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#0496FD]">
                    <BookOpen className="h-4 w-4" />
                    AlivePost Journal
                  </div>
                  <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                    Clinical Articles by {doctor.name}
                  </h2>
                </div>
                <Button asChild variant="outline" size="sm" className="rounded-full">
                  <Link href="/blog">View all articles</Link>
                </Button>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {doctor.blogPosts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#F7F9FC]/60 p-5 transition-all hover:-translate-y-0.5 hover:border-[#0496FD]/40 hover:bg-white"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#0496FD]" />
                          {formatDate(post.publishedAt || post.createdAt)}
                        </span>
                        {post.disease && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#7CC242]/30 bg-[#F1F8E9] px-2.5 py-0.5 text-[11px] font-medium text-[#356812]">
                            <HeartPulse className="h-3 w-3 text-[#5FA329]" />
                            {post.disease.name}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display mt-3 line-clamp-2 text-lg font-semibold text-[#0A1630] group-hover:text-[#0B2E6B]">
                        {post.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {post.summary}
                      </p>
                    </div>

                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0496FD]">
                      Read article
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
