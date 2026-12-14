"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  Clock,
  Search,
  Stethoscope,
  X,
} from "lucide-react"

import { PageHero } from "@/components/landing/page-hero"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { extractFirstImageFromHtml } from "@/components/blog/blog-content"
import { useDebounce } from "@/hooks/use-debounce"
import { getBlogPosts, type BlogPost } from "@/lib/api"

const PAGE_SIZE = 9

function formatDate(dateStr: string | null) {
  if (!dateStr) return ""
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function postCover(post: BlogPost): string | null {
  return post.images[0] || extractFirstImageFromHtml(post.content)
}

export default function BlogListingPage() {
  const [searchValue, setSearchValue] = useState("")
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebounce(searchValue.trim(), 300)

  const query = useQuery({
    queryKey: ["public-blogs", page, debouncedSearch],
    queryFn: () =>
      getBlogPosts({
        page,
        limit: PAGE_SIZE,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      }),
  })

  const blogs = query.data?.data?.blogs ?? []
  const pagination = query.data?.data?.pagination
  const showFeatured = page === 1 && !debouncedSearch && blogs.length > 0
  const featured = showFeatured ? blogs[0] : null
  const gridPosts = showFeatured ? blogs.slice(1) : blogs

  return (
    <div className="relative bg-white">
      <PageHero
        eyebrow="AlivePost Journal"
        title={
          <>
            Clinical insights &amp;{" "}
            <span className="text-brand-gradient">recovery stories.</span>
          </>
        }
        description="Structured recovery playbooks, patient education guides, and clinical perspectives shared by doctors and partner hospitals."
        className="pb-14 md:pb-16"
      >
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value)
              setPage(1)
            }}
            placeholder="Search articles, doctors, or hospitals..."
            className="h-12 rounded-full border-slate-200 bg-white pl-11 pr-10 text-sm shadow-sm focus-visible:border-[#0496FD] focus-visible:ring-4 focus-visible:ring-[#0496FD]/10"
          />
          {searchValue && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchValue("")
                setPage(1)
              }}
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </PageHero>

      <section className="bg-[#F7F9FC] px-4 pb-24 pt-4 md:px-6 md:pb-32">
        <div className="mx-auto max-w-6xl space-y-10">
          {query.isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5"
                >
                  <Skeleton className="h-48 w-full rounded-2xl" />
                  <Skeleton className="mt-5 h-6 w-4/5" />
                  <Skeleton className="mt-3 h-4 w-full" />
                  <Skeleton className="mt-2 h-4 w-2/3" />
                </div>
              ))}
            </div>
          ) : blogs.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-3xl border border-slate-200/80 bg-white p-12 text-center shadow-xs">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0496FD]/10 text-[#0496FD]">
                <BookOpen className="h-6 w-6" />
              </div>
              <h2 className="font-display mt-5 text-2xl font-semibold text-[#0A1630]">
                {debouncedSearch ? "No matching articles" : "No articles published yet"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {debouncedSearch
                  ? "Try searching with different keywords, a doctor name, or a hospital name."
                  : "Clinical guides and recovery stories published by the AlivePost team will appear here."}
              </p>
              {debouncedSearch && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchValue("")
                    setPage(1)
                  }}
                  className="mt-5 rounded-full"
                >
                  Reset search
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Featured article */}
              {featured && (
                <Link
                  href={`/blog/${featured.slug}`}
                  className="group grid overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_40px_-24px_rgba(10,22,48,0.25)] transition-all hover:-translate-y-0.5 hover:border-[#0496FD]/40 lg:grid-cols-[1.15fr_1fr]"
                >
                  <div className="relative min-h-[260px] overflow-hidden bg-slate-100 lg:min-h-[360px]">
                    {postCover(featured) ? (
                      <img
                        src={postCover(featured)!}
                        alt={featured.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A1630] via-[#0B2E6B] to-[#12506B] text-white/40">
                        <BookOpen className="h-14 w-14" />
                      </div>
                    )}
                    <span className="absolute left-5 top-5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#0A1630] shadow-xs backdrop-blur">
                      Featured
                    </span>
                  </div>

                  <div className="flex flex-col justify-between p-7 md:p-10">
                    <div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#0496FD]" />
                          {formatDate(featured.publishedAt || featured.createdAt)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#7CC242]" />
                          {featured.readingTimeMinutes} min read
                        </span>
                      </div>

                      <h2 className="font-display mt-4 text-2xl font-semibold leading-tight tracking-[-0.025em] text-[#0A1630] transition-colors group-hover:text-[#0B2E6B] md:text-3xl">
                        {featured.title}
                      </h2>
                      <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-slate-600">
                        {featured.summary}
                      </p>

                      {(featured.doctor || featured.hospital) && (
                        <div className="mt-5 flex flex-wrap gap-2">
                          {featured.doctor && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FF] px-3 py-1 text-xs font-medium text-[#0B2E6B]">
                              <Stethoscope className="h-3.5 w-3.5 text-[#0496FD]" />
                              {featured.doctor.name}
                            </span>
                          )}
                          {featured.hospital && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                              <Building2 className="h-3.5 w-3.5 text-[#7CC242]" />
                              {featured.hospital.name}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0496FD]">
                      Read article
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              )}

              {/* Article grid */}
              {gridPosts.length > 0 && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {gridPosts.map((post) => {
                    const cover = postCover(post)
                    return (
                      <Link
                        key={post.id}
                        href={`/blog/${post.slug}`}
                        className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_8px_28px_-20px_rgba(10,22,48,0.22)] transition-all hover:-translate-y-0.5 hover:border-[#0496FD]/40"
                      >
                        <div className="relative h-52 overflow-hidden bg-slate-100">
                          {cover ? (
                            <img
                              src={cover}
                              alt={post.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A1630] to-[#0B2E6B] text-white/35">
                              <BookOpen className="h-10 w-10" />
                            </div>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-6">
                          <div>
                            <div className="flex items-center gap-3 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-[#0496FD]" />
                                {formatDate(post.publishedAt || post.createdAt)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-[#7CC242]" />
                                {post.readingTimeMinutes} min
                              </span>
                            </div>

                            <h3 className="font-display mt-3 line-clamp-2 text-xl font-semibold leading-snug tracking-[-0.02em] text-[#0A1630] transition-colors group-hover:text-[#0B2E6B]">
                              {post.title}
                            </h3>
                            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                              {post.summary}
                            </p>
                          </div>

                          <div className="mt-5 space-y-4">
                            {(post.doctor || post.hospital) && (
                              <div className="flex flex-wrap gap-1.5">
                                {post.doctor && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-[11px] font-medium text-[#0B2E6B]">
                                    <Stethoscope className="h-3 w-3 text-[#0496FD]" />
                                    {post.doctor.name}
                                  </span>
                                )}
                                {post.hospital && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                                    <Building2 className="h-3 w-3 text-[#7CC242]" />
                                    {post.hospital.name}
                                  </span>
                                )}
                              </div>
                            )}

                            <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0496FD]">
                              Read more
                              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                            </div>
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-full bg-white"
                  >
                    Previous
                  </Button>
                  <span className="px-3 text-sm tabular-nums text-slate-600">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={page >= pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    className="rounded-full bg-white"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  )
}
