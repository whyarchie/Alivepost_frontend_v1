"use client"

import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  Clock,
  HeartPulse,
  MapPin,
  Phone,
  Stethoscope,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { BlogContent } from "@/components/blog/blog-content"
import { getBlogPost } from "@/lib/api"
import { buildGoogleMapsUrl, buildTelUrl } from "@/lib/utils"

export default function BlogArticlePage() {
  const params = useParams<{ slug: string }>()
  const slug = params?.slug
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)

  const postQuery = useQuery({
    queryKey: ["public-blog-detail", slug],
    queryFn: () => getBlogPost(slug!),
    enabled: Boolean(slug),
  })

  const post = postQuery.data?.data

  if (postQuery.isLoading) {
    return (
      <div className="bg-white pb-24 pt-32 md:pt-40">
        <div className="mx-auto max-w-3xl space-y-6 px-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-80 w-full rounded-3xl" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    )
  }

  if (postQuery.isError || !post) {
    return (
      <div className="bg-[#F7F9FC] pb-28 pt-36 md:pt-44">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#0A1630]">
            Article not found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This blog post may have been unpublished or moved.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link href="/blog">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to all articles
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  const publishedDate = new Date(
    post.publishedAt || post.createdAt,
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  const coverImage = post.images[0] ?? null
  const extraImages = post.images.slice(1)

  return (
    <article className="bg-white">
      {/* Header band */}
      <header className="relative overflow-hidden border-b border-slate-200/70 bg-[#F7F9FC] pb-14 pt-32 md:pb-20 md:pt-40">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="bg-dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_30%,black,transparent)]" />
        </div>

        <div className="mx-auto max-w-3xl px-6">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-[#0A1630]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to blog
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#0496FD]" />
              {publishedDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#7CC242]" />
              {post.readingTimeMinutes} min read
            </span>
            {post.disease && (
              <Link
                href={`/blog?diseaseId=${post.disease.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#7CC242]/35 bg-[#F1F8E9] px-3 py-1 text-xs font-semibold text-[#356812] transition-colors hover:bg-[#E5F2D6]"
              >
                <HeartPulse className="h-3.5 w-3.5 text-[#5FA329]" />
                {post.disease.name}
                <span className="rounded-full bg-white/80 px-1.5 py-0.2 text-[10px] font-medium uppercase tracking-wide text-[#4E8F1C]">
                  {post.disease.type === "CHRONIC" ? "Chronic" : "Acute"}
                </span>
              </Link>
            )}
          </div>

          <h1 className="font-display mt-4 text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0A1630] sm:text-4xl md:text-5xl">
            {post.title}
          </h1>

          <p className="mt-5 text-lg leading-relaxed text-slate-600 md:text-xl">
            {post.summary}
          </p>

          {(post.disease || post.doctor || post.hospital) && (
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {post.disease && (
                <Link
                  href={`/blog?diseaseId=${post.disease.id}`}
                  className="group flex items-start gap-3.5 rounded-2xl border border-[#7CC242]/30 bg-white p-4 shadow-xs transition-colors hover:border-[#7CC242] sm:col-span-2"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1F8E9] text-[#5FA329]">
                    <HeartPulse className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Condition Classification
                      </p>
                      <span className="rounded-full bg-[#F1F8E9] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#356812]">
                        {post.disease.type === "CHRONIC" ? "Chronic" : "Acute"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-[#0A1630] group-hover:text-[#356812]">
                      {post.disease.name}
                    </p>
                    {post.disease.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                        {post.disease.description}
                      </p>
                    )}
                  </div>
                </Link>
              )}

              {post.doctor && (
                <Link
                  href={`/doctor/${encodeURIComponent(post.doctor.username)}`}
                  className="group flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition-colors hover:border-[#0496FD]/50"
                >
                  {post.doctor.profileImage ? (
                    <img
                      src={post.doctor.profileImage}
                      alt={post.doctor.name}
                      className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0496FD]">
                      <Stethoscope className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Medical Author
                    </p>
                    <p className="truncate text-sm font-semibold text-[#0A1630] group-hover:text-[#0B2E6B]">
                      {post.doctor.name}
                    </p>
                    <p className="text-xs text-slate-600">
                      {post.doctor.specialization.name}
                      {post.doctor.education.length > 0
                        ? ` · ${post.doctor.education.join(", ")}`
                        : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {post.doctor.yoe} yrs experience ·{" "}
                      <span className="font-medium text-[#0496FD] group-hover:underline">
                        View profile
                      </span>
                    </p>
                  </div>
                </Link>
              )}

              {post.hospital && (
                <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition-colors hover:border-[#7CC242]/60">
                  {post.hospital.logoUrl ? (
                    <img
                      src={post.hospital.logoUrl}
                      alt={post.hospital.name}
                      className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7CC242]/15 text-[#4E8F1C]">
                      <Building2 className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Partner Hospital
                    </p>
                    <Link
                      href={`/hospital/${post.hospital.id}`}
                      className="block truncate text-sm font-semibold text-[#0A1630] hover:text-[#356812] hover:underline"
                    >
                      {post.hospital.name}
                    </Link>
                    <a
                      href={buildGoogleMapsUrl(
                        post.hospital.name,
                        post.hospital.address,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 flex items-start gap-1 text-xs text-slate-600 hover:text-[#0496FD] hover:underline"
                      title="Open address in Google Maps"
                    >
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-[#0496FD]" />
                      <span className="line-clamp-2">{post.hospital.address}</span>
                    </a>
                    {post.hospital.helplineNumber && (
                      <a
                        href={buildTelUrl(post.hospital.helplineNumber)}
                        className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#0496FD] hover:underline"
                        title="Call hospital helpline"
                      >
                        <Phone className="h-3 w-3 text-slate-400" />
                        {post.hospital.helplineNumber}
                      </a>
                    )}
                    <Link
                      href={`/hospital/${post.hospital.id}`}
                      className="mt-1 inline-block text-[11px] font-medium text-[#5FA329] hover:underline"
                    >
                      View hospital profile
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Body */}
      <div className="mx-auto max-w-3xl px-6 py-12 md:py-16">
        {coverImage && (
          <div className="mb-10 overflow-hidden rounded-3xl border border-slate-200 shadow-[0_20px_50px_-28px_rgba(10,22,48,0.3)]">
            <img
              src={coverImage}
              alt={post.title}
              className="max-h-[480px] w-full cursor-zoom-in object-cover"
              onClick={() => setLightboxImage(coverImage)}
            />
          </div>
        )}

        <BlogContent html={post.content} />

        {extraImages.length > 0 && (
          <section className="mt-14 border-t border-slate-200 pt-10">
            <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-[#0A1630]">
              Article Gallery
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {extraImages.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setLightboxImage(url)}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 text-left"
                >
                  <img
                    src={url}
                    alt={`${post.title} image ${idx + 2}`}
                    className="h-56 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="mt-14 flex items-center justify-between border-t border-slate-200 pt-8">
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/blog">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              All articles
            </Link>
          </Button>
          <Button asChild className="rounded-full bg-[#0A1630] hover:bg-[#0B2E6B]">
            <Link href="/contact">Schedule Demo Day</Link>
          </Button>
        </div>
      </div>

      <Dialog
        open={Boolean(lightboxImage)}
        onOpenChange={(open) => !open && setLightboxImage(null)}
      >
        <DialogContent className="max-w-4xl border-0 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">Article image preview</DialogTitle>
          {lightboxImage && (
            <img
              src={lightboxImage}
              alt={post.title}
              className="max-h-[85vh] w-full rounded-2xl object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </article>
  )
}
