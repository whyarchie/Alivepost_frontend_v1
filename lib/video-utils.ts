export interface ParsedVideoPresentation {
  kind: "native" | "embed" | "external";
  platform: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  externalUrl?: string;
  isVertical: boolean;
}

export function extractYouTubeInfo(
  rawUrl: string,
): { id: string; isShort: boolean } | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)
        ? { id, isShort: false }
        : null;
    }
    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (url.pathname === "/watch") {
        const id = url.searchParams.get("v");
        return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)
          ? { id, isShort: false }
          : null;
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live")
      ) {
        const id = parts[1];
        if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
          return { id, isShort: parts[0] === "shorts" };
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function extractVimeoId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const parts = url.pathname.split("/").filter(Boolean);
      const numeric = parts.find((part) => /^\d{5,15}$/.test(part));
      return numeric ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

export function extractInstagramInfo(
  rawUrl: string,
): { kind: "reel" | "p" | "tv"; code: string } | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "instagram.com" || host === "m.instagram.com") {
      const parts = url.pathname.split("/").filter(Boolean);
      const kind = parts[0]?.toLowerCase();
      const code = parts[1];
      if (
        (kind === "reel" || kind === "reels" || kind === "p" || kind === "tv") &&
        code &&
        /^[a-zA-Z0-9_-]{5,40}$/.test(code)
      ) {
        return {
          kind: kind === "reels" ? "reel" : kind,
          code,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function isDirectVideoAssetUrl(rawUrl: string): boolean {
  if (rawUrl.startsWith("/api/v1/doctor/videos/file/")) return true;
  try {
    const url = new URL(rawUrl);
    return /\.(mp4|webm|mov|m4v)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function parseVideoPresentation(
  sourceType: "UPLOAD" | "LINK",
  videoUrl: string,
  explicitThumbnail?: string | null,
): ParsedVideoPresentation {
  if (sourceType === "UPLOAD" || isDirectVideoAssetUrl(videoUrl)) {
    return {
      kind: "native",
      platform: sourceType === "UPLOAD" ? "Short Video" : "Direct Video",
      thumbnailUrl: explicitThumbnail || undefined,
      externalUrl: sourceType === "LINK" ? videoUrl : undefined,
      isVertical: sourceType === "UPLOAD",
    };
  }

  const yt = extractYouTubeInfo(videoUrl);
  if (yt) {
    return {
      kind: "embed",
      platform: yt.isShort ? "YouTube Shorts" : "YouTube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${yt.id}?rel=0`,
      thumbnailUrl:
        explicitThumbnail || `https://img.youtube.com/vi/${yt.id}/hqdefault.jpg`,
      externalUrl: videoUrl,
      isVertical: yt.isShort,
    };
  }

  const vimeoId = extractVimeoId(videoUrl);
  if (vimeoId) {
    return {
      kind: "embed",
      platform: "Vimeo",
      embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
      thumbnailUrl: explicitThumbnail || undefined,
      externalUrl: videoUrl,
      isVertical: false,
    };
  }

  const ig = extractInstagramInfo(videoUrl);
  if (ig) {
    return {
      kind: "embed",
      platform: ig.kind === "reel" ? "Instagram Reel" : "Instagram",
      embedUrl: `https://www.instagram.com/${ig.kind}/${ig.code}/embed/`,
      thumbnailUrl: explicitThumbnail || undefined,
      externalUrl: videoUrl,
      isVertical: ig.kind === "reel",
    };
  }

  let platform = "Video Link";
  let isVertical = false;
  try {
    const host = new URL(videoUrl).hostname.replace(/^www\./i, "").toLowerCase();
    if (host.includes("instagram.com")) {
      platform = videoUrl.includes("/reel") ? "Instagram Reel" : "Instagram";
      isVertical = videoUrl.includes("/reel");
    } else if (host.includes("facebook.com") || host.includes("fb.watch")) {
      platform = "Facebook Video";
    } else if (host.includes("linkedin.com")) {
      platform = "LinkedIn Video";
    } else if (host.includes("loom.com")) {
      platform = "Loom";
    } else if (host.includes("drive.google.com")) {
      platform = "Google Drive";
    } else {
      platform = host;
    }
  } catch {
    // keep default label
  }

  return {
    kind: "external",
    platform,
    thumbnailUrl: explicitThumbnail || undefined,
    externalUrl: videoUrl,
    isVertical,
  };
}

export function formatVideoDuration(seconds?: number | null): string | null {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
