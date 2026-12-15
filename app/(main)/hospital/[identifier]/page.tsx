"use client"

import { useState } from "react"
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
  CalendarCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  HeartPulse,
  Image as ImageIcon,
  IndianRupee,
  Languages,
  MapPin,
  Phone,
  Play,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
  Video,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import {
  getPublicHospitalProfile,
  type PublicHospitalVideoSummary,
} from "@/lib/api"
import { buildGoogleMapsUrl, buildTelUrl } from "@/lib/utils"
import { formatVideoDuration, parseVideoPresentation } from "@/lib/video-utils"

function getHospitalInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "HP"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function getDoctorInitials(name: string): string {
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

export default function PublicHospitalProfilePage() {
  const params = useParams<{ identifier: string }>()
  const identifier = params?.identifier
    ? decodeURIComponent(params.identifier)
    : ""

  const [activeVideo, setActiveVideo] =
    useState<PublicHospitalVideoSummary | null>(null)
  const [selectedTopic, setSelectedTopic] = useState<string>("ALL")
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ["public-hospital-profile", identifier],
    queryFn: () => getPublicHospitalProfile(identifier),
    enabled: Boolean(identifier),
  })

  const hospital = query.data?.data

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

  if (query.isError || !hospital) {
    const errorMessage =
      query.error instanceof Error ? query.error.message : ""
    const isNotFound =
      !errorMessage || /not found|invalid hospital/i.test(errorMessage)

    return (
      <div className="bg-[#F7F9FC] pb-28 pt-36 md:pt-44">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <Building2 className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#0A1630]">
            {isNotFound
              ? "Hospital profile not found"
              : "Could not load hospital profile"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {isNotFound ? (
              <>
                We couldn&apos;t find a verified partner hospital for{" "}
                <span className="font-medium text-[#0A1630]">
                  {identifier || "unknown"}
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
      label: "Affiliated Doctors",
      value: String(hospital.stats.totalDoctors),
      sub: "Verified specialists & clinicians",
      icon: Users,
      tone: "bg-[#EEF4FF] text-[#0496FD]",
    },
    {
      label: "Conditions Cured",
      value: String(hospital.stats.uniqueConditionsCured),
      sub: "Distinct medical conditions recovered",
      icon: HeartPulse,
      tone: "bg-[#F1F8E9] text-[#5FA329]",
    },
    {
      label: "Successful Recoveries",
      value: String(hospital.stats.totalCuredCases),
      sub: "Anonymized recovery outcomes",
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Total Cases Managed",
      value: String(hospital.stats.totalCasesTreated),
      sub: `Across ${hospital.stats.uniqueConditionsTreated} ${
        hospital.stats.uniqueConditionsTreated === 1
          ? "condition"
          : "conditions"
      }`,
      icon: Stethoscope,
      tone: "bg-slate-100 text-[#0A1630]",
    },
  ]

  return (
    <div className="bg-white">
      {/* Header / Hospital Identity Card */}
      <header className="relative overflow-hidden border-b border-slate-200/70 bg-[#F7F9FC] pb-14 pt-32 md:pb-16 md:pt-38">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_20%,black,transparent)]" />
        </div>

        <div className="mx-auto max-w-5xl px-4 md:px-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_20px_50px_-32px_rgba(10,22,48,0.28)] md:p-10">
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-5">
                {hospital.logoUrl ? (
                  <img
                    src={hospital.logoUrl}
                    alt={`${hospital.name} logo`}
                    className="h-20 w-20 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-md md:h-24 md:w-24"
                  />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0A1630] via-[#0B2E6B] to-[#5FA329] font-display text-2xl font-semibold text-white shadow-md md:h-24 md:w-24 md:text-3xl">
                    {getHospitalInitials(hospital.name)}
                  </div>
                )}

                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F8E9] px-3 py-1 text-xs font-semibold text-[#356812]">
                      <Building2 className="h-3.5 w-3.5 text-[#5FA329]" />
                      Partner Hospital
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                      <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Verified on AlivePost
                    </span>
                  </div>

                  <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[#0A1630] md:text-4xl">
                    {hospital.name}
                  </h1>

                  <p className="text-sm font-medium text-slate-500">
                    @{hospital.userId} ·{" "}
                    <span className="text-[#0A1630]">
                      {hospital.stats.totalDoctors}{" "}
                      {hospital.stats.totalDoctors === 1 ? "doctor" : "doctors"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start gap-3 md:items-end">
                <Button
                  asChild
                  className="h-11 rounded-full bg-[#0A1630] px-6 text-sm font-semibold text-white shadow-sm hover:bg-[#0B2E6B]"
                >
                  <Link
                    href={`/hospital/${encodeURIComponent(hospital.userId || String(hospital.id))}/book`}
                  >
                    <CalendarCheck className="mr-2 h-4 w-4 text-[#7CC242]" />
                    Book Appointment
                  </Link>
                </Button>

                {hospital.helplineNumber && (
                  <a
                    href={buildTelUrl(hospital.helplineNumber)}
                    className="group shrink-0 rounded-2xl border border-slate-200 bg-[#F7F9FC] px-5 py-3 text-left transition-colors hover:border-[#5FA329]/50 hover:bg-[#F1F8E9]/40 md:text-right"
                    title="Call hospital helpline"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      24/7 Helpline
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 font-display text-lg font-semibold text-[#0A1630] group-hover:text-[#356812]">
                      <Phone className="h-4 w-4 text-[#5FA329]" />
                      {hospital.helplineNumber}
                    </p>
                  </a>
                )}
              </div>
            </div>

            {/* Metadata strip */}
            <div className="mt-7 border-t border-slate-100 pt-6">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0A1630]">
                  <MapPin className="h-4 w-4 text-[#0496FD]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Address
                  </p>
                  <a
                    href={buildGoogleMapsUrl(hospital.name, hospital.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/map mt-0.5 block text-sm font-medium text-[#0A1630] hover:text-[#0496FD]"
                  >
                    <span className="group-hover/map:underline">
                      {hospital.address}
                    </span>
                    <span className="ml-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0496FD]">
                      Open in Google Maps
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <section className="bg-[#F7F9FC] px-4 py-12 md:px-6 md:py-16">
        <div className="mx-auto max-w-5xl space-y-12">
          {/* Stats */}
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

          {/* Health Tips & Short Videos */}
          {(hospital.videos?.length ?? 0) > 0 && (() => {
            const videos = hospital.videos ?? []
            const topics = Array.from(
              new Set(
                videos
                  .map((v) => v.topic?.trim())
                  .filter((t): t is string => Boolean(t)),
              ),
            )
            const filteredVideos =
              selectedTopic === "ALL"
                ? videos
                : videos.filter((v) => (v.topic?.trim() || "") === selectedTopic)

            return (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#0496FD]">
                      <Film className="h-4 w-4" />
                      Health Tips &amp; Short Videos
                    </div>
                    <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                      Video Guidance from {hospital.name}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Doctor-led short clips and health tips published in partnership with {hospital.name}.
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F7F9FC] px-3 py-1.5 text-xs font-medium text-slate-600">
                    <Video className="h-3.5 w-3.5 text-[#5FA329]" />
                    {videos.length} {videos.length === 1 ? "video" : "videos"}
                  </span>
                </div>

                {topics.length > 1 && (
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTopic("ALL")}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        selectedTopic === "ALL"
                          ? "bg-[#0A1630] text-white"
                          : "border border-slate-200 bg-[#F7F9FC] text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      All topics ({videos.length})
                    </button>
                    {topics.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => setSelectedTopic(topic)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          selectedTopic === topic
                            ? "bg-[#0496FD] text-white"
                            : "border border-slate-200 bg-[#F7F9FC] text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredVideos.map((video) => {
                    const parsed = parseVideoPresentation(
                      video.sourceType,
                      video.videoUrl,
                      video.thumbnailUrl,
                    )
                    const duration = formatVideoDuration(video.durationSec)

                    return (
                      <div
                        key={video.id}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F7F9FC]/60 transition-all hover:-translate-y-0.5 hover:border-[#0496FD]/40 hover:bg-white hover:shadow-sm"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveVideo(video)}
                          className="relative aspect-video w-full overflow-hidden bg-[#0A1630] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0496FD]"
                        >
                          {parsed.thumbnailUrl ? (
                            <img
                              src={parsed.thumbnailUrl}
                              alt={video.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : parsed.kind === "native" ? (
                            <video
                              src={`${video.videoUrl}#t=0.5`}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover opacity-90"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0A1630] via-[#0B2E6B] to-[#12506B] px-4 text-center text-white">
                              <Sparkles className="h-7 w-7 text-[#7CC242]" />
                              <span className="mt-2 text-xs font-medium text-white/80">
                                {parsed.platform}
                              </span>
                            </div>
                          )}

                          <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/35">
                            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#0A1630] shadow-lg transition-transform group-hover:scale-110">
                              <Play className="ml-0.5 h-5 w-5 fill-[#0A1630]" />
                            </span>
                          </div>

                          <div className="absolute left-3 top-3">
                            <span className="rounded-full bg-[#0A1630]/80 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                              {parsed.platform}
                            </span>
                          </div>

                          {duration && (
                            <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white">
                              <Clock className="h-3 w-3" />
                              {duration}
                            </span>
                          )}
                        </button>

                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {video.topic && (
                                <span className="inline-flex items-center rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2E6B]">
                                  {video.topic}
                                </span>
                              )}
                              {video.disease && (
                                <Link
                                  href={`/blog?diseaseId=${video.disease.id}`}
                                  className="inline-flex items-center gap-1 rounded-full border border-[#7CC242]/35 bg-[#F1F8E9] px-2.5 py-0.5 text-[11px] font-medium text-[#356812] hover:border-[#5FA329]"
                                >
                                  <HeartPulse className="h-3 w-3 text-[#5FA329]" />
                                  {video.disease.name}
                                </Link>
                              )}
                            </div>

                            <h3 className="font-display mt-2.5 line-clamp-2 text-base font-semibold text-[#0A1630]">
                              <button
                                type="button"
                                onClick={() => setActiveVideo(video)}
                                className="text-left hover:text-[#0496FD]"
                              >
                                {video.title}
                              </button>
                            </h3>

                            <Link
                              href={`/doctor/${encodeURIComponent(video.doctor.username)}`}
                              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0496FD]"
                            >
                              <Stethoscope className="h-3 w-3" />
                              {video.doctor.name}
                            </Link>

                            {video.description && (
                              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                                {video.description}
                              </p>
                            )}
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs">
                            <span className="text-slate-400">
                              {formatDate(video.createdAt)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveVideo(video)}
                              className="inline-flex items-center gap-1 font-semibold text-[#0496FD] hover:underline"
                            >
                              {parsed.kind === "external" ? "Open video" : "Watch tip"}
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}

          {/* Affiliated Doctors */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#0496FD]">
                  <Stethoscope className="h-4 w-4" />
                  Medical Team
                </div>
                <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                  Doctors Practicing at {hospital.name}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Explore verified doctor profiles, clinical qualifications, and health-tip guidance.
                </p>
              </div>
            </div>

            {hospital.doctors.length === 0 ? (
              <div className="py-10 text-center">
                <Stethoscope className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-[#0A1630]">
                  No public doctor profiles listed yet
                </p>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {hospital.doctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#F7F9FC]/60 p-5 transition-all hover:border-[#0496FD]/50 hover:bg-white"
                  >
                    <div>
                      <div className="flex items-start gap-3.5">
                        {doc.profileImage ? (
                          <img
                            src={doc.profileImage}
                            alt={doc.name}
                            className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A1630] to-[#0496FD] font-display text-sm font-semibold text-white">
                            {getDoctorInitials(doc.name)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link
                              href={`/doctor/${encodeURIComponent(doc.username)}`}
                              className="font-display truncate text-base font-semibold text-[#0A1630] hover:text-[#0496FD] hover:underline"
                            >
                              {doc.name}
                            </Link>
                            <span className="rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2E6B]">
                              {doc.specialization.name}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            @{doc.username} ·{" "}
                            <span className="font-medium text-slate-700">
                              {doc.yoe} {doc.yoe === 1 ? "yr" : "yrs"} exp
                            </span>
                            {doc.education.length > 0
                              ? ` · ${doc.education.join(", ")}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      {doc.about && (
                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {doc.about}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs">
                      <div className="flex items-center gap-3 text-slate-500">
                        {doc.consultationFee !== null && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#0A1630]">
                            <IndianRupee className="h-3 w-3 text-[#0496FD]" />
                            {doc.consultationFee.toLocaleString("en-IN")}
                          </span>
                        )}
                        {doc.languages.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Languages className="h-3 w-3 text-[#7CC242]" />
                            {doc.languages.slice(0, 2).join(", ")}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <Link
                          href={`/doctor/${encodeURIComponent(doc.username)}`}
                          className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-[#0496FD]"
                        >
                          Profile
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Button
                          asChild
                          size="sm"
                          className="h-7 rounded-full bg-[#0A1630] px-3 text-[11px] font-semibold text-white hover:bg-[#0B2E6B]"
                        >
                          <Link
                            href={`/hospital/${encodeURIComponent(hospital.userId || String(hospital.id))}/book?doctorId=${doc.id}`}
                          >
                            <CalendarCheck className="mr-1 h-3 w-3 text-[#7CC242]" />
                            Book
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hospital Facilities & Services */}
          {(hospital.facilities?.length ?? 0) > 0 && (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#5FA329]">
                <CheckCircle2 className="h-4 w-4" />
                Infrastructure &amp; Care
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                Facilities at {hospital.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Available departments, diagnostic support, and patient amenities.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(hospital.facilities ?? []).map((facility) => (
                  <div
                    key={facility}
                    className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-[#F7F9FC]/70 px-4 py-3 text-sm font-medium text-[#0A1630]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5FA329]" />
                    <span className="truncate">{facility}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hospital Photo Gallery */}
          {(hospital.images?.length ?? 0) > 0 && (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#0496FD]">
                <ImageIcon className="h-4 w-4" />
                Hospital Campus &amp; Wards
              </div>
              <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                Photos of {hospital.name}
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(hospital.images ?? []).map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setLightboxImage(imgUrl)}
                    className="group relative aspect-video overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0496FD]"
                  >
                    <img
                      src={imgUrl}
                      alt={`${hospital.name} photo ${idx + 1}`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Medical Conditions Helped to Cure */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#5FA329]">
                  <Award className="h-4 w-4" />
                  Clinical Track Record
                </div>
                <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                  Conditions Managed &amp; Recovered
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Anonymized recovery outcomes recorded at {hospital.name}.
                </p>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F7F9FC] px-3 py-1.5 text-xs font-medium text-slate-600">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0496FD]" />
                Aggregated outcomes · No patient details disclosed
              </span>
            </div>

            {hospital.curedConditions.length === 0 ? (
              <div className="py-10 text-center">
                <HeartPulse className="mx-auto h-9 w-9 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-[#0A1630]">
                  No recovered condition milestones recorded yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Anonymized recovery statistics will appear here as cases reach recovery.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {hospital.curedConditions.map((condition) => (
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
                              ? "border border-amber-200/70 bg-amber-50 text-amber-800"
                              : "border border-sky-200/70 bg-sky-50 text-sky-800"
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

            {hospital.treatedConditions.length > hospital.curedConditions.length && (
              <div className="mt-8 border-t border-slate-100 pt-6">
                <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">
                  All Conditions Under Care
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {hospital.treatedConditions.map((condition) => (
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

          {/* Published Articles */}
          {hospital.blogPosts.length > 0 && (
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#0496FD]">
                    <BookOpen className="h-4 w-4" />
                    AlivePost Journal
                  </div>
                  <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0A1630]">
                    Clinical Articles from {hospital.name}
                  </h2>
                </div>
                <Button asChild variant="outline" size="sm" className="rounded-full">
                  <Link href="/blog">View all articles</Link>
                </Button>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {hospital.blogPosts.map((post) => (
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

                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0496FD] inline-flex items-center gap-1">
                        Read article
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                      {post.doctor && (
                        <span className="text-slate-500">
                          By {post.doctor.name}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Video Player Modal */}
      <Dialog
        open={Boolean(activeVideo)}
        onOpenChange={(open) => {
          if (!open) setActiveVideo(null)
        }}
      >
        <DialogContent className="gap-0 overflow-hidden rounded-2xl border-slate-200 p-0 sm:max-w-2xl">
          {activeVideo && (() => {
            const parsed = parseVideoPresentation(
              activeVideo.sourceType,
              activeVideo.videoUrl,
              activeVideo.thumbnailUrl,
            )

            return (
              <>
                <DialogHeader className="border-b border-slate-100 px-6 pb-4 pt-5 text-left">
                  <div className="flex flex-wrap items-center gap-2 pr-6">
                    <span className="rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B2E6B]">
                      {parsed.platform}
                    </span>
                    {activeVideo.topic && (
                      <span className="rounded-full border border-slate-200 bg-[#F7F9FC] px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        {activeVideo.topic}
                      </span>
                    )}
                    {activeVideo.disease && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#7CC242]/35 bg-[#F1F8E9] px-2.5 py-0.5 text-[11px] font-medium text-[#356812]">
                        <HeartPulse className="h-3 w-3 text-[#5FA329]" />
                        {activeVideo.disease.name}
                      </span>
                    )}
                    <Link
                      href={`/doctor/${encodeURIComponent(activeVideo.doctor.username)}`}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 hover:border-[#0496FD]/50 hover:text-[#0496FD]"
                    >
                      <Stethoscope className="h-3 w-3 text-[#0496FD]" />
                      {activeVideo.doctor.name}
                    </Link>
                  </div>
                  <DialogTitle className="font-display mt-2 text-lg font-semibold text-[#0A1630]">
                    {activeVideo.title}
                  </DialogTitle>
                  {activeVideo.description && (
                    <DialogDescription className="text-sm text-slate-600">
                      {activeVideo.description}
                    </DialogDescription>
                  )}
                </DialogHeader>

                <div className="bg-black">
                  {parsed.kind === "native" ? (
                    <video
                      key={activeVideo.videoUrl}
                      src={activeVideo.videoUrl}
                      controls
                      autoPlay
                      playsInline
                      className="mx-auto max-h-[70vh] w-full bg-black"
                    />
                  ) : parsed.kind === "embed" && parsed.embedUrl ? (
                    <div
                      className={
                        parsed.isVertical
                          ? "mx-auto aspect-[9/16] max-h-[70vh] w-full max-w-[380px]"
                          : "aspect-video w-full"
                      }
                    >
                      <iframe
                        src={parsed.embedUrl}
                        title={activeVideo.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center bg-gradient-to-br from-[#0A1630] via-[#0B2E6B] to-[#12506B] px-6 py-14 text-center text-white">
                      <Film className="h-10 w-10 text-[#7CC242]" />
                      <p className="mt-3 text-base font-semibold">
                        Watch on {parsed.platform}
                      </p>
                      <p className="mt-1 max-w-md text-xs text-white/75">
                        This video is hosted externally on {parsed.platform}. Open it in a new tab to watch.
                      </p>
                      {parsed.externalUrl && (
                        <Button
                          asChild
                          className="mt-5 rounded-full bg-white text-[#0A1630] hover:bg-slate-100"
                        >
                          <a
                            href={parsed.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="mr-1.5 h-4 w-4" />
                            Open video link
                          </a>
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {parsed.externalUrl && (
                  <div className="flex items-center justify-between border-t border-slate-100 bg-[#F7F9FC] px-6 py-3 text-xs text-slate-500">
                    <span>Shared at {hospital.name}</span>
                    <a
                      href={parsed.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#0496FD] hover:underline"
                    >
                      Open original link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </>
            )
          })()}
        </DialogContent>
      </Dialog>

      {/* Gallery Image Lightbox */}
      <Dialog
        open={Boolean(lightboxImage)}
        onOpenChange={(open) => {
          if (!open) setLightboxImage(null)
        }}
      >
        <DialogContent className="overflow-hidden rounded-2xl border-slate-200 bg-black p-0 sm:max-w-4xl">
          <DialogTitle className="sr-only">Hospital photo preview</DialogTitle>
          {lightboxImage && (
            <img
              src={lightboxImage}
              alt={hospital.name}
              className="max-h-[85vh] w-full object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
