"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { toast } from "sonner"

import {
  getHospitalMe,
  updateHospitalMe,
  uploadHospitalMedia,
} from "@/lib/api"
import { PageContainer, PageHeader, Panel } from "@/components/dashboard/kit"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"

const SUGGESTED_FACILITIES = [
  "24/7 Emergency",
  "ICU & Critical Care",
  "Diagnostic Lab",
  "In-house Pharmacy",
  "Ambulance Service",
  "Radiology & X-Ray",
  "Operation Theatre",
  "Cashless Insurance",
  "Physiotherapy",
  "Dialysis Unit",
]

export default function HospitalProfileSettingsPage() {
  const queryClient = useQueryClient()
  const logoInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)

  const meQuery = useQuery({
    queryKey: ["hospital-me"],
    queryFn: getHospitalMe,
  })

  const hospital = meQuery.data?.data

  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [facilities, setFacilities] = useState<string[]>([])
  const [facilityInput, setFacilityInput] = useState("")
  const [images, setImages] = useState<string[]>([])

  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)

  useEffect(() => {
    if (!hospital) return
    setLogoUrl(hospital.logoUrl ?? null)
    setFacilities(hospital.facilities ?? [])
    setImages(hospital.images ?? [])
  }, [hospital])

  const saveMutation = useMutation({
    mutationFn: () =>
      updateHospitalMe({
        logoUrl,
        facilities,
        images,
      }),
    onSuccess: (res) => {
      toast.success("Hospital profile updated", {
        description: "Logo, facilities, and gallery photos are live on your public page.",
      })
      queryClient.setQueryData(["hospital-me"], res)
      queryClient.invalidateQueries({ queryKey: ["public-hospital-profile"] })
    },
    onError: (err: Error) => {
      toast.error("Failed to save profile", { description: err.message })
    },
  })

  async function handleLogoUpload(file: File | undefined) {
    if (!file) return
    setUploadingLogo(true)
    try {
      const res = await uploadHospitalMedia(file, "HOSPITAL_LOGO")
      setLogoUrl(res.data.url)
      toast.success("Hospital logo uploaded", {
        description: "Click Save changes to publish.",
      })
    } catch (err: unknown) {
      toast.error("Logo upload failed", {
        description: err instanceof Error ? err.message : "Could not upload logo",
      })
    } finally {
      setUploadingLogo(false)
      if (logoInputRef.current) logoInputRef.current.value = ""
    }
  }

  async function handleGalleryUpload(files: FileList | null) {
    if (!files || files.length === 0) return
    const remaining = 12 - images.length
    if (remaining <= 0) {
      toast.error("Maximum 12 hospital photos allowed")
      return
    }
    const selected = Array.from(files).slice(0, remaining)
    setUploadingGallery(true)
    try {
      const uploadedUrls: string[] = []
      for (const file of selected) {
        const res = await uploadHospitalMedia(file, "HOSPITAL_GALLERY")
        uploadedUrls.push(res.data.url)
      }
      setImages((prev) => Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 12))
      toast.success(
        `${uploadedUrls.length} ${uploadedUrls.length === 1 ? "photo" : "photos"} uploaded`,
      )
    } catch (err: unknown) {
      toast.error("Photo upload failed", {
        description: err instanceof Error ? err.message : "Could not upload photo",
      })
    } finally {
      setUploadingGallery(false)
      if (galleryInputRef.current) galleryInputRef.current.value = ""
    }
  }

  function addFacility(raw?: string) {
    const clean = (raw ?? facilityInput).trim()
    if (clean.length < 2) return
    if (facilities.length >= 30) {
      toast.error("Maximum 30 facilities allowed")
      return
    }
    if (facilities.some((f) => f.toLowerCase() === clean.toLowerCase())) {
      setFacilityInput("")
      return
    }
    setFacilities((prev) => [...prev, clean.slice(0, 60)])
    if (!raw) setFacilityInput("")
  }

  if (meQuery.isLoading) {
    return (
      <PageContainer>
        <Skeleton className="h-12 w-64 rounded-xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </PageContainer>
    )
  }

  const publicSlug = hospital?.userId || (hospital?.id ? String(hospital.id) : "")

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Account"
        title="Hospital profile"
        description="Manage your public hospital logo, available facilities, and campus/ward photos."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {publicSlug && (
              <Button variant="outline" className="rounded-xl bg-white" asChild>
                <Link
                  href={`/hospital/${encodeURIComponent(publicSlug)}`}
                  target="_blank"
                >
                  <ExternalLink className="mr-1.5 h-4 w-4" />
                  View public profile
                </Link>
              </Button>
            )}
            <Button
              type="button"
              className="rounded-xl"
              disabled={saveMutation.isPending || uploadingLogo || uploadingGallery}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-1.5 h-4 w-4" />
                  Save changes
                </>
              )}
            </Button>
          </div>
        }
      />

      {/* Read-only identity summary */}
      {hospital && (
        <Panel className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-lg font-semibold text-foreground">
                {hospital.name}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {hospital.address}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  Helpline: {hospital.helplineNumber}
                </span>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs text-slate-600">
              @{hospital.userId}
            </span>
          </div>
        </Panel>
      )}

      {/* Hospital Logo */}
      <Panel
        title="Hospital Logo"
        description="Displayed at the top of your public hospital profile and partner hospital cards."
        icon={Building2}
        bodyClassName="p-6"
      >
        <input
          ref={logoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={(e) => handleLogoUpload(e.target.files?.[0])}
        />
        <div className="flex flex-wrap items-center gap-5">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Hospital logo"
              className="h-24 w-24 rounded-2xl border border-border bg-white object-cover shadow-xs"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-border bg-brand-mist text-muted-foreground">
              <Building2 className="h-8 w-8" />
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl bg-white"
                disabled={uploadingLogo}
                onClick={() => logoInputRef.current?.click()}
              >
                {uploadingLogo ? (
                  <>
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="mr-1.5 h-4 w-4" />
                    {logoUrl ? "Change logo" : "Upload logo"}
                  </>
                )}
              </Button>
              {logoUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  className="rounded-xl text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => setLogoUrl(null)}
                >
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  Remove
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Square PNG, JPEG, WebP, GIF, or AVIF up to 10 MB. Stored securely in object storage.
            </p>
          </div>
        </div>
      </Panel>

      {/* Hospital Facilities */}
      <Panel
        title="Facilities & Services"
        description="Highlight departments, diagnostic labs, emergency support, and patient amenities."
        icon={CheckCircle2}
        bodyClassName="space-y-4 p-6"
      >
        <div className="flex flex-wrap gap-2">
          <div className="min-w-[220px] flex-1">
            <Label htmlFor="facility-input" className="sr-only">
              Add facility
            </Label>
            <Input
              id="facility-input"
              value={facilityInput}
              onChange={(e) => setFacilityInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  addFacility()
                }
              }}
              placeholder="e.g. 24/7 Cardiac ICU, MRI & CT Scan..."
              className="rounded-xl bg-white"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="rounded-xl bg-white"
            onClick={() => addFacility()}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add facility
          </Button>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            Quick add:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_FACILITIES.map((item) => {
              const already = facilities.some(
                (f) => f.toLowerCase() === item.toLowerCase(),
              )
              return (
                <button
                  key={item}
                  type="button"
                  disabled={already}
                  onClick={() => addFacility(item)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                    already
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 opacity-70"
                      : "border-border bg-white text-slate-700 hover:border-brand-blue"
                  }`}
                >
                  {already ? `✓ ${item}` : `+ ${item}`}
                </button>
              )
            })}
          </div>
        </div>

        {facilities.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
            No facilities added yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {facilities.map((facility) => (
              <span
                key={facility}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-brand-mist px-3 py-1.5 text-xs font-medium text-foreground"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                {facility}
                <button
                  type="button"
                  onClick={() =>
                    setFacilities((prev) => prev.filter((f) => f !== facility))
                  }
                  className="ml-0.5 rounded-full p-0.5 text-muted-foreground hover:bg-white hover:text-foreground"
                  aria-label={`Remove ${facility}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </Panel>

      {/* Hospital Gallery Images */}
      <Panel
        title={`Hospital Photos (${images.length}/12)`}
        description="Showcase your reception, wards, ICU, labs, and campus."
        icon={ImagePlus}
        bodyClassName="space-y-4 p-6"
      >
        <input
          ref={galleryInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={(e) => handleGalleryUpload(e.target.files)}
        />

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl bg-white"
            disabled={uploadingGallery || images.length >= 12}
            onClick={() => galleryInputRef.current?.click()}
          >
            {uploadingGallery ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                Uploading photos...
              </>
            ) : (
              <>
                <ImagePlus className="mr-1.5 h-4 w-4" />
                Upload hospital photos
              </>
            )}
          </Button>
          <span className="text-xs text-muted-foreground">
            Up to 12 photos · max 10 MB each
          </span>
        </div>

        {images.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
            No hospital photos uploaded yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {images.map((url, idx) => (
              <div
                key={url}
                className="group relative aspect-video overflow-hidden rounded-xl border border-border bg-slate-100"
              >
                <img
                  src={url}
                  alt={`Hospital photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setImages((prev) => prev.filter((item) => item !== url))
                  }
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white opacity-90 transition-opacity hover:bg-red-600"
                  title="Remove photo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </PageContainer>
  )
}
