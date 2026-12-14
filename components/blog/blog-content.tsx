"use client"

import { useMemo } from "react"
import { cn } from "@/lib/utils"

const BLOCKED_TAGS = /<(script|style|iframe|object|embed|svg|math|noscript|template|form|input|textarea|button|select)\b[^>]*>[\s\S]*?<\/\1>/gi
const BLOCKED_SELF_TAGS = /<(script|style|iframe|object|embed|svg|math|noscript|template|form|input|textarea|button|select)\b[^>]*\/?>/gi

export function sanitizeClientHtml(html: string): string {
  if (!html) return ""
  return html
    .replace(BLOCKED_TAGS, "")
    .replace(BLOCKED_SELF_TAGS, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, '$1="#"')
}

export function extractFirstImageFromHtml(html: string): string | null {
  const match = html.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)
  return match?.[1] ?? null
}

export function BlogContent({
  html,
  className,
}: {
  html: string
  className?: string
}) {
  const safeHtml = useMemo(() => sanitizeClientHtml(html), [html])

  return (
    <div
      className={cn("blog-prose", className)}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  )
}
