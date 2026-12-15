"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  HeartPulse,
  Link2,
  Loader2,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react"
import { toast } from "sonner"

import {
  createDoctorVideo,
  deleteDoctorVideo,
  getAllDiseases,
  listDoctorVideos,
  updateDoctorVideo,
  uploadDoctorVideoFile,
  type Doctor,
  type DoctorVideoItem,
  type DoctorVideoSource,
} from "@/lib/api"
import { parseVideoPresentation } from "@/lib/video-utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"

const TOPIC_SUGGESTIONS = [
  "Preventive Care",
  "Heart Health",
  "Diabetes & Diet",
  "Daily Habits",
  "Medication Guide",
  "Mental Wellness",
  "Post-Surgery Care",
]

interface DiseaseOption {
  id: number
  name: string
  type: "CHRONIC" | "ACUTE"
}

export function DoctorVideosDialog({
  doctor,
  open,
  onOpenChange,
}: {
  doctor: Doctor | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [editingVideo, setEditingVideo] = useState<DoctorVideoItem | null>(null)
  const [sourceType, setSourceType] = useState<DoctorVideoSource>("LINK")
  const [title, setTitle] = useState("")
  const [topic, setTopic] = useState("")
  const [diseaseId, setDiseaseId] = useState<string>("NONE")
  const [description, setDescription] = useState("")
  const [videoUrl, setVideoUrl] = useState("")
  const [linkHospital, setLinkHospital] = useState(true)
  const [published, setPublished] = useState(true)

  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadedFileName, setUploadedFileName] = useState("")
  const [previewVideo, setPreviewVideo] = useState<DoctorVideoItem | null>(null)

  const doctorId = doctor?.id ?? null

  const videosQuery = useQuery({
    queryKey: ["doctor-videos", doctorId],
    queryFn: () => listDoctorVideos({ doctorId: doctorId!, published: "all" }),
    enabled: open && doctorId !== null,
  })

  const diseasesQuery = useQuery({
    queryKey: ["diseases-all"],
    queryFn: () => getAllDiseases(),
    enabled: open,
  })

  const diseases: DiseaseOption[] = diseasesQuery.data?.data ?? []
  const videos = videosQuery.data?.data ?? []

  function resetForm() {
    setEditingVideo(null)
    setSourceType("LINK")
    setTitle("")
    setTopic("")
    setDiseaseId("NONE")
    setDescription("")
    setVideoUrl("")
    setLinkHospital(true)
    setPublished(true)
    setUploadedFileName("")
    setUploadProgress(0)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  useEffect(() => {
    if (!open) {
      resetForm()
      setPreviewVideo(null)
    }
  }, [open])

  function startEdit(video: DoctorVideoItem) {
    setEditingVideo(video)
    setSourceType(video.sourceType)
    setTitle(video.title)
    setTopic(video.topic ?? "")
    setDiseaseId(video.diseaseId ? String(video.diseaseId) : "NONE")
    setDescription(video.description ?? "")
    setVideoUrl(video.videoUrl)
    setLinkHospital(Boolean(video.hospitalId))
    setPublished(video.published)
    setUploadedFileName(video.sourceType === "UPLOAD" ? "Uploaded short video" : "")
  }

  async function handleFileSelect(file: File | undefined) {
    if (!file || !doctorId) return
    setUploading(true)
    setUploadProgress(0)
    try {
      const res = await uploadDoctorVideoFile(file, doctorId, setUploadProgress)
      setSourceType("UPLOAD")
      setVideoUrl(res.data.url)
      setUploadedFileName(res.data.fileName)
      if (!title.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim()
        if (cleanName.length >= 3) setTitle(cleanName.slice(0, 120))
      }
      toast.success("Short video uploaded", {
        description: "Add a title and save to publish on the doctor profile.",
      })
    } catch (err: any) {
      toast.error("Video upload failed", {
        description: err?.message || "Could not upload video",
      })
    } finally {
      setUploading(false)
    }
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!doctorId) throw new Error("Select a doctor first")
      const cleanTitle = title.trim()
      if (cleanTitle.length < 3) {
        throw new Error("Title must be at least 3 characters")
      }
      const cleanUrl = videoUrl.trim()
      if (!cleanUrl) {
        throw new Error(
          sourceType === "UPLOAD"
            ? "Upload a short video first"
            : "Paste a valid video link",
        )
      }

      let currentHospitalId: number | null | undefined = linkHospital ? undefined : null
      if (linkHospital) {
        try {
          const raw = localStorage.getItem("hospitalInfo")
          const parsed = raw ? JSON.parse(raw) : null
          if (typeof parsed?.id === "number" && parsed.id > 0) {
            currentHospitalId = parsed.id
          }
        } catch {
          // Backend defaults hospitalId to the authenticated hospital when omitted.
        }
      }

      const payload = {
        title: cleanTitle,
        topic: topic.trim() || null,
        hospitalId: currentHospitalId,
        diseaseId: diseaseId !== "NONE" ? Number(diseaseId) : null,
        description: description.trim() || null,
        sourceType,
        videoUrl: cleanUrl,
        published,
      }

      if (editingVideo) {
        return updateDoctorVideo(editingVideo.id, payload)
      }
      return createDoctorVideo({
        doctorId,
        ...payload,
      })
    },
    onSuccess: () => {
      toast.success(editingVideo ? "Video updated" : "Video added to doctor profile")
      queryClient.invalidateQueries({ queryKey: ["doctor-videos", doctorId] })
      if (doctor?.username) {
        queryClient.invalidateQueries({
          queryKey: ["public-doctor-profile", doctor.username],
        })
      }
      resetForm()
    },
    onError: (err: Error) => {
      toast.error("Failed to save video", { description: err.message })
    },
  })

  const togglePublishMutation = useMutation({
    mutationFn: (video: DoctorVideoItem) =>
      updateDoctorVideo(video.id, { published: !video.published }),
    onSuccess: (res) => {
      toast.success(
        res.data.published ? "Video is now visible on profile" : "Video hidden",
      )
      queryClient.invalidateQueries({ queryKey: ["doctor-videos", doctorId] })
    },
    onError: (err: Error) => {
      toast.error("Failed to update visibility", { description: err.message })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (videoId: number) => deleteDoctorVideo(videoId),
    onSuccess: () => {
      toast.success("Video removed")
      queryClient.invalidateQueries({ queryKey: ["doctor-videos", doctorId] })
      if (editingVideo) resetForm()
    },
    onError: (err: Error) => {
      toast.error("Failed to delete video", { description: err.message })
    },
  })

  const linkPreview =
    sourceType === "LINK" && videoUrl.trim()
      ? parseVideoPresentation("LINK", videoUrl.trim())
      : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-border p-0 shadow-[0_24px_64px_-24px_rgba(10,22,48,0.45)] sm:max-w-3xl">
        <DialogHeader className="border-b border-border px-6 pb-4 pt-5 text-left">
          <div className="flex items-start gap-3 pr-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/15">
              <Film className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="font-display text-[17px] font-semibold">
                Health Tip Videos — {doctor?.name}
              </DialogTitle>
              <DialogDescription className="text-[13px]">
                Upload short videos (MP4, WebM, MOV) or add video links (YouTube, Shorts, Reels, Vimeo) to show on @{doctor?.username}&apos;s public profile.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="max-h-[72vh] space-y-6 overflow-y-auto px-6 py-5">
          {/* Add / Edit Video Form */}
          <div className="space-y-4 rounded-2xl border border-border bg-brand-mist/40 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {editingVideo ? "Edit health tip video" : "Add new health tip video"}
              </p>
              {editingVideo && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={resetForm}
                >
                  <X className="mr-1 h-3.5 w-3.5" />
                  Cancel edit
                </Button>
              )}
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-white p-1">
              <button
                type="button"
                onClick={() => {
                  setSourceType("LINK")
                  if (videoUrl.startsWith("/api/v1/doctor/videos/file/")) {
                    setVideoUrl("")
                    setUploadedFileName("")
                  }
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  sourceType === "LINK"
                    ? "bg-[#0A1630] text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                Video Link (YouTube / Reels)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceType("UPLOAD")
                  if (videoUrl && !videoUrl.startsWith("/api/v1/doctor/videos/file/")) {
                    setVideoUrl("")
                  }
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  sourceType === "UPLOAD"
                    ? "bg-[#0A1630] text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Short Video
              </button>
            </div>

            {sourceType === "LINK" ? (
              <div className="space-y-1.5">
                <Label htmlFor="doc-video-link">Video URL *</Label>
                <Input
                  id="doc-video-link"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/shorts/... or https://www.instagram.com/reel/..."
                  className="bg-white"
                />
                {linkPreview && (
                  <p className="flex items-center gap-1.5 text-xs text-slate-600">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Detected: <strong>{linkPreview.platform}</strong>
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Short Video File (MP4, WebM, MOV · max 50 MB) *</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files?.[0])}
                />
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white p-3.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Uploading {uploadProgress}%
                      </>
                    ) : (
                      <>
                        <Upload className="mr-1.5 h-3.5 w-3.5" />
                        {videoUrl ? "Replace video" : "Choose video file"}
                      </>
                    )}
                  </Button>
                  {videoUrl ? (
                    <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      {uploadedFileName || "Video uploaded & ready"}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Vertical shorts (9:16) or landscape tips supported.
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="doc-video-title">Title *</Label>
                <Input
                  id="doc-video-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 3 Morning Habits for Healthy BP"
                  className="bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-video-topic">Health Tip Topic</Label>
                <Input
                  id="doc-video-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Heart Care, Nutrition"
                  className="bg-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {TOPIC_SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTopic(item)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    topic === item
                      ? "bg-[#0496FD] text-white"
                      : "border border-border bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Related Disease (optional)</Label>
                <Select value={diseaseId} onValueChange={setDiseaseId}>
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>
                    {diseases.map((d) => (
                      <SelectItem key={d.id} value={String(d.id)}>
                        {d.name} ({d.type === "CHRONIC" ? "Chronic" : "Acute"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end justify-between rounded-xl border border-border bg-white px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Link with your hospital
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Show your hospital name on this video
                  </p>
                </div>
                <Switch checked={linkHospital} onCheckedChange={setLinkHospital} />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-white px-3.5 py-2.5">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Show on public profile
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Visible to patients visiting @{doctor?.username}
                </p>
              </div>
              <Switch checked={published} onCheckedChange={setPublished} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doc-video-desc">Short Description / Key Tip</Label>
              <Textarea
                id="doc-video-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief takeaway or patient instruction shown under the video..."
                className="bg-white"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                disabled={saveMutation.isPending || uploading}
                onClick={() => saveMutation.mutate()}
                className="rounded-xl"
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingVideo ? (
                  <>
                    <Pencil className="mr-1.5 h-4 w-4" />
                    Update video
                  </>
                ) : (
                  <>
                    <Plus className="mr-1.5 h-4 w-4" />
                    Add to profile
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Existing Videos List */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Saved Videos ({videos.length})
            </p>

            {videosQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : videos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 text-center">
                <Video className="mx-auto h-8 w-8 text-muted-foreground/60" />
                <p className="mt-2 text-sm font-medium text-foreground">
                  No health-tip videos yet
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Upload a short clip or paste a YouTube / Reels link above.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {videos.map((v) => {
                  const parsed = parseVideoPresentation(
                    v.sourceType,
                    v.videoUrl,
                    v.thumbnailUrl,
                  )
                  return (
                    <div
                      key={v.id}
                      className="flex flex-col gap-3 rounded-xl border border-border bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewVideo((prev) => (prev?.id === v.id ? null : v))
                          }
                          className="relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#0A1630] text-white"
                          title="Preview video"
                        >
                          {parsed.thumbnailUrl ? (
                            <img
                              src={parsed.thumbnailUrl}
                              alt={v.title}
                              className="h-full w-full object-cover opacity-80"
                            />
                          ) : null}
                          <Play className="absolute h-5 w-5 fill-white text-white drop-shadow" />
                        </button>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-[#EEF4FF] px-2 py-0.5 text-[10px] font-semibold text-[#0B2E6B]">
                              {parsed.platform}
                            </span>
                            {v.topic && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                                {v.topic}
                              </span>
                            )}
                            {v.disease && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F1F8E9] px-2 py-0.5 text-[10px] font-medium text-[#356812]">
                                <HeartPulse className="h-2.5 w-2.5" />
                                {v.disease.name}
                              </span>
                            )}
                            {v.hospital && (
                              <span className="inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                                <Building2 className="h-2.5 w-2.5 text-[#0496FD]" />
                                {v.hospital.name}
                              </span>
                            )}
                            {!v.published && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                Hidden
                              </span>
                            )}
                          </div>
                          <p className="truncate text-sm font-semibold text-foreground">
                            {v.title}
                          </p>
                          {v.description && (
                            <p className="line-clamp-1 text-xs text-muted-foreground">
                              {v.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-xs"
                          onClick={() => togglePublishMutation.mutate(v)}
                          title={v.published ? "Hide from profile" : "Publish to profile"}
                        >
                          {v.published ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-xs"
                          onClick={() => startEdit(v)}
                          title="Edit video"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => deleteMutation.mutate(v.id)}
                          disabled={deleteMutation.isPending}
                          title="Delete video"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {previewVideo && (
              <div className="overflow-hidden rounded-xl border border-border bg-black">
                <div className="flex items-center justify-between bg-[#0A1630] px-3 py-2 text-xs text-white">
                  <span className="truncate font-medium">Preview: {previewVideo.title}</span>
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(null)}
                    className="rounded p-1 hover:bg-white/10"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {(() => {
                  const parsed = parseVideoPresentation(
                    previewVideo.sourceType,
                    previewVideo.videoUrl,
                    previewVideo.thumbnailUrl,
                  )
                  if (parsed.kind === "native") {
                    return (
                      <video
                        key={previewVideo.videoUrl}
                        src={previewVideo.videoUrl}
                        controls
                        playsInline
                        className="mx-auto max-h-72 w-full"
                      />
                    )
                  }
                  if (parsed.kind === "embed" && parsed.embedUrl) {
                    return (
                      <div className="aspect-video w-full">
                        <iframe
                          src={parsed.embedUrl}
                          title={previewVideo.title}
                          allowFullScreen
                          className="h-full w-full border-0"
                        />
                      </div>
                    )
                  }
                  return (
                    <div className="flex items-center justify-between bg-slate-900 px-4 py-4 text-xs text-white">
                      <span className="truncate">{previewVideo.videoUrl}</span>
                      <a
                        href={previewVideo.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-3 inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-[#0A1630]"
                      >
                        Open link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )
                })()}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-border bg-brand-mist/60 px-6 py-4">
          <DialogClose asChild>
            <Button type="button" variant="outline" className="rounded-xl bg-white">
              Close
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}
