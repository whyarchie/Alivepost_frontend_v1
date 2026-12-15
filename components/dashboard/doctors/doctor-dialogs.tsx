"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import {
  AtSign,
  Award,
  BadgeCheck,
  BriefcaseMedical,
  Camera,
  Eye,
  EyeOff,
  FileBadge2,
  Film,
  IndianRupee,
  Languages,
  Link2,
  Loader2,
  Mail,
  Phone,
  Plus,
  Stethoscope,
  Trash2,
  Unlink,
  Upload,
  Users,
} from "lucide-react"
import { toast } from "sonner"

import {
  assignDoctor,
  createDoctor,
  createSpecialization,
  DOCTOR_EDUCATION_VALUES,
  getAllSpecializations,
  getDoctorById,
  removeDoctor,
  searchSpecializations,
  updateDoctorProfileImage,
  uploadDoctorProfileImage,
  type Doctor,
  type DoctorEducation,
} from "@/lib/api"
import { useDebounce } from "@/hooks/use-debounce"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { InitialsAvatar, StatusPill } from "@/components/dashboard/kit"
import { AddDialogBody, AddDialogFooter, Req } from "@/components/dashboard/catalog/catalog-page"
import { SpecializationSelector } from "@/components/dashboard/doctors/specialization-selector"

/* ─────────────────────────── Constants & Schemas ─────────────────────────── */

const GENDER_LABELS = {
  MALE: "Male",
  FEMALE: "Female",
  OTHER: "Other",
} as const

const createDoctorFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Doctor name must be at least 2 characters")
      .max(60, "Doctor name cannot exceed 60 characters"),
    username: z
      .string()
      .trim()
      .min(4, "Username must be at least 4 characters")
      .max(30, "Username cannot exceed 30 characters")
      .regex(
        /^[a-zA-Z0-9_.]+$/,
        "Only letters, numbers, underscores, and dots are allowed",
      ),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(50, "Password cannot exceed 50 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/[0-9]/, "Must contain at least one number"),
    yoe: z.coerce
      .number({ invalid_type_error: "Enter years of experience" })
      .int("Must be a whole number")
      .min(0, "Cannot be negative")
      .max(80, "Cannot exceed 80"),
    gender: z.enum(["MALE", "FEMALE", "OTHER"], {
      required_error: "Select a gender",
    }),
    specializationId: z.string().min(1, "Select a specialization"),
    education: z
      .array(z.enum(DOCTOR_EDUCATION_VALUES))
      .min(1, "Select at least one qualification"),
    registrationNumber: z
      .string()
      .trim()
      .min(3, "Registration number must be at least 3 characters")
      .max(60, "Registration number cannot exceed 60 characters"),
    contactEmail: z
      .string()
      .trim()
      .email("Enter a valid contact email")
      .max(255, "Email cannot exceed 255 characters"),
    contactNumber: z
      .string()
      .trim()
      .regex(/^[0-9]{10,15}$/, "Contact number must be 10–15 digits"),
    consultationFee: z
      .string()
      .trim()
      .refine(
        (val) => {
          if (!val) return true
          const n = Number(val)
          return Number.isInteger(n) && n >= 0 && n <= 1_000_000
        },
        "Fee must be a whole number between 0 and 1,000,000",
      ),
    languagesInput: z.string().trim().optional(),
    about: z
      .string()
      .trim()
      .refine(
        (val) => !val || (val.length >= 10 && val.length <= 2000),
        "About must be between 10 and 2000 characters",
      ),
  })
  .superRefine((data, ctx) => {
    if (!data.languagesInput) return
    const langs = parseLanguages(data.languagesInput)
    if (langs.length > 15) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["languagesInput"],
        message: "Cannot list more than 15 languages",
      })
      return
    }
    const invalid = langs.find((l) => l.length < 2 || l.length > 40)
    if (invalid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["languagesInput"],
        message: "Each language must be 2–40 characters",
      })
    }
  })

const assignDoctorFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(4, "Username must be at least 4 characters")
    .max(30, "Username cannot exceed 30 characters")
    .regex(
      /^[a-zA-Z0-9_.]+$/,
      "Only letters, numbers, underscores, and dots are allowed",
    ),
  password: z.string().min(1, "Doctor password is required").max(50),
})

const specializationFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
})

function parseLanguages(raw?: string): string[] {
  if (!raw) return []
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  )
}

/* ─────────────────────────── Add Doctor Dialog ─────────────────────────── */

export function AddDoctorDialog({
  open,
  onOpenChange,
  onSuccess,
  onSwitchToAssign,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  onSwitchToAssign: (username?: string) => void
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [profileImage, setProfileImage] = useState<string | null>(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement>(null)

  const form = useForm<z.infer<typeof createDoctorFormSchema>>({
    resolver: zodResolver(createDoctorFormSchema),
    defaultValues: {
      name: "",
      username: "",
      password: "",
      yoe: 0,
      gender: undefined,
      specializationId: "",
      education: ["MBBS"],
      registrationNumber: "",
      contactEmail: "",
      contactNumber: "",
      consultationFee: "",
      languagesInput: "",
      about: "",
    },
  })

  const createMutation = useMutation({
    mutationFn: (values: z.infer<typeof createDoctorFormSchema>) => {
      const languages = parseLanguages(values.languagesInput)
      return createDoctor({
        name: values.name,
        username: values.username,
        password: values.password,
        yoe: values.yoe,
        gender: values.gender,
        specializationId: Number(values.specializationId),
        education: values.education as DoctorEducation[],
        registrationNumber: values.registrationNumber,
        contactEmail: values.contactEmail,
        contactNumber: values.contactNumber,
        ...(values.consultationFee
          ? { consultationFee: Number(values.consultationFee) }
          : {}),
        ...(languages.length > 0 ? { languages } : {}),
        ...(values.about ? { about: values.about } : {}),
        ...(profileImage ? { profileImage } : {}),
      })
    },
    onSuccess: (res) => {
      toast.success("Doctor Created", {
        description: `${res.data?.name || "Doctor"} has been created and linked to your hospital.`,
      })
      form.reset()
      setShowPassword(false)
      setProfileImage(null)
      onOpenChange(false)
      onSuccess()
    },
    onError: (error: Error) => {
      const mentionsAssign = error.message.toLowerCase().includes("assign")
      toast.error("Failed to Create Doctor", {
        description: error.message,
        ...(mentionsAssign
          ? {
              action: {
                label: "Link existing",
                onClick: () => {
                  const username = form.getValues("username")
                  onOpenChange(false)
                  onSwitchToAssign(username)
                },
              },
            }
          : {}),
      })
    },
  })

  const pending = createMutation.isPending

  function toggleEducation(qual: DoctorEducation) {
    const current = form.getValues("education")
    const exists = current.includes(qual)
    const next = exists
      ? current.filter((item) => item !== qual)
      : [...current, qual]
    form.setValue("education", next, { shouldValidate: true })
  }

  async function handleAvatarUpload(file: File | undefined) {
    if (!file) return
    setUploadingPhoto(true)
    try {
      const res = await uploadDoctorProfileImage(file)
      setProfileImage(res.data.url)
      toast.success("Profile photo uploaded")
    } catch (err: unknown) {
      toast.error("Photo upload failed", {
        description: err instanceof Error ? err.message : "Could not upload photo",
      })
    } finally {
      setUploadingPhoto(false)
      if (avatarInputRef.current) avatarInputRef.current.value = ""
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-border p-0 shadow-[0_24px_64px_-24px_rgba(10,22,48,0.45)] sm:max-w-2xl">
        <DialogHeader className="flex-row items-start gap-3.5 space-y-0 border-b border-border px-6 pb-5 pt-6 text-left">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/15">
            <Stethoscope className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-1 pr-6">
            <DialogTitle className="font-display text-[17px] font-semibold tracking-[-0.01em]">
              Add a new doctor
            </DialogTitle>
            <DialogDescription className="text-[13px] leading-relaxed">
              Create a doctor account with clinical profile details. Already have an account at another hospital?{" "}
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false)
                  onSwitchToAssign(form.getValues("username"))
                }}
                className="font-medium text-brand-blue hover:underline"
              >
                Link existing doctor
              </button>
              .
            </DialogDescription>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}>
            <AddDialogBody className="max-h-[68vh] space-y-5 overflow-y-auto">
              {/* Profile picture */}
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-brand-mist/40 p-3.5">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  className="hidden"
                  onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                />
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="Doctor avatar preview"
                    className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-border bg-white text-muted-foreground">
                    <Camera className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-semibold text-foreground">
                    Profile picture{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 rounded-lg bg-white text-xs"
                      disabled={pending || uploadingPhoto}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      {uploadingPhoto ? (
                        <>
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="mr-1.5 h-3.5 w-3.5" />
                          {profileImage ? "Change photo" : "Upload photo"}
                        </>
                      )}
                    </Button>
                    {profileImage && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 rounded-lg text-xs text-red-600 hover:bg-red-50"
                        onClick={() => setProfileImage(null)}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Account credentials */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>
                        Full name <Req />
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Dr. Shivam Singh"
                          {...field}
                          disabled={pending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Username <Req />
                      </FormLabel>
                      <div className="relative">
                        <AtSign className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <FormControl>
                          <Input
                            placeholder="dr.shivam"
                            className="pl-8"
                            autoComplete="off"
                            {...field}
                            disabled={pending}
                          />
                        </FormControl>
                      </div>
                      <FormDescription className="text-xs">
                        4–30 chars (letters, numbers, _ and .)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Password <Req />
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input
                            type={showPassword ? "text" : "password"}
                            placeholder="Min 8 chars (A-z, 0-9)"
                            className="pr-10"
                            autoComplete="new-password"
                            {...field}
                            disabled={pending}
                          />
                        </FormControl>
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                          aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      <FormDescription className="text-xs">
                        Upper, lower &amp; number required
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Clinical credentials */}
              <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
                <FormField
                  control={form.control}
                  name="gender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Gender <Req />
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={pending}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select gender" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="MALE">Male</SelectItem>
                          <SelectItem value="FEMALE">Female</SelectItem>
                          <SelectItem value="OTHER">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="yoe"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Experience (yrs) <Req />
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={80}
                          placeholder="8"
                          {...field}
                          disabled={pending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="consultationFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Consultation fee (₹)</FormLabel>
                      <div className="relative">
                        <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            placeholder="900"
                            className="pl-8"
                            {...field}
                            disabled={pending}
                          />
                        </FormControl>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="specializationId"
                  render={({ field, fieldState }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>
                        Specialization <Req />
                      </FormLabel>
                      <FormControl>
                        <SpecializationSelector
                          value={field.value}
                          onChange={field.onChange}
                          disabled={pending}
                          invalid={!!fieldState.error}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="registrationNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Registration no. <Req />
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="DMC-2018-49201"
                          {...field}
                          disabled={pending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Education multi-select */}
              <FormField
                control={form.control}
                name="education"
                render={({ field }) => (
                  <FormItem className="border-t border-border pt-4">
                    <FormLabel>
                      Education qualifications <Req />
                    </FormLabel>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {DOCTOR_EDUCATION_VALUES.map((qual) => {
                        const selected = field.value.includes(qual)
                        return (
                          <button
                            key={qual}
                            type="button"
                            disabled={pending}
                            onClick={() => toggleEducation(qual)}
                            className={cn(
                              "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                              selected
                                ? "border-brand-navy bg-brand-navy text-white"
                                : "border-border bg-white text-slate-700 hover:bg-brand-mist",
                            )}
                          >
                            {qual}
                          </button>
                        )
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Contact & bio */}
              <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="contactEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Contact email <Req />
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="doctor@hospital.org"
                          {...field}
                          disabled={pending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="contactNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Contact number <Req />
                      </FormLabel>
                      <FormControl>
                        <Input
                          inputMode="tel"
                          placeholder="9811011099"
                          {...field}
                          disabled={pending}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        10–15 digits
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="languagesInput"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>
                        Languages{" "}
                        <span className="font-normal text-muted-foreground">
                          (optional)
                        </span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="English, Hindi"
                          {...field}
                          disabled={pending}
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Comma-separated list (e.g. English, Hindi, Marathi)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="about"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>
                        About{" "}
                        <span className="font-normal text-muted-foreground">
                          (optional)
                        </span>
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Consultant physician focusing on chronic metabolic and cardiovascular care."
                          className="min-h-20 resize-none"
                          {...field}
                          disabled={pending}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </AddDialogBody>

            <AddDialogFooter pending={pending} submitLabel="Add doctor" />
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

/* ─────────────────────────── Assign Existing Doctor Dialog ─────────────────────────── */

export function AssignDoctorDialog({
  open,
  onOpenChange,
  initialUsername = "",
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialUsername?: string
  onSuccess: () => void
}) {
  const [showPassword, setShowPassword] = useState(false)

  const form = useForm<z.infer<typeof assignDoctorFormSchema>>({
    resolver: zodResolver(assignDoctorFormSchema),
    defaultValues: { username: initialUsername, password: "" },
  })

  useEffect(() => {
    if (open) {
      form.reset({ username: initialUsername, password: "" })
      setShowPassword(false)
    }
  }, [open, initialUsername, form])

  const assignMutation = useMutation({
    mutationFn: (values: z.infer<typeof assignDoctorFormSchema>) =>
      assignDoctor({ username: values.username, password: values.password }),
    onSuccess: (res) => {
      toast.success("Doctor Linked", {
        description: `${res.data?.name || "Doctor"} has been linked to your hospital.`,
      })
      form.reset()
      onOpenChange(false)
      onSuccess()
    },
    onError: (error: Error) => {
      toast.error("Failed to Link Doctor", { description: error.message })
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-border p-0 shadow-[0_24px_64px_-24px_rgba(10,22,48,0.45)] sm:max-w-md">
        <DialogHeader className="flex-row items-start gap-3.5 space-y-0 border-b border-border px-6 pb-5 pt-6 text-left">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/15">
            <Link2 className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-1 pr-6">
            <DialogTitle className="font-display text-[17px] font-semibold tracking-[-0.01em]">
              Link existing doctor
            </DialogTitle>
            <DialogDescription className="text-[13px] leading-relaxed">
              Enter the doctor&apos;s username and password to verify and link their existing account to your hospital.
            </DialogDescription>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit((v) => assignMutation.mutate(v))}>
            <AddDialogBody>
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Doctor username <Req />
                    </FormLabel>
                    <div className="relative">
                      <AtSign className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <FormControl>
                        <Input
                          placeholder="dr.sharma"
                          className="pl-8"
                          autoComplete="off"
                          {...field}
                          disabled={assignMutation.isPending}
                        />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Doctor password <Req />
                    </FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter doctor's password"
                          className="pr-10"
                          autoComplete="off"
                          {...field}
                          disabled={assignMutation.isPending}
                        />
                      </FormControl>
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </AddDialogBody>

            <div className="flex flex-col-reverse gap-2 border-t border-border bg-brand-mist/60 px-6 py-4 sm:flex-row sm:justify-end">
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl bg-white"
                  disabled={assignMutation.isPending}
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                className="min-w-32 rounded-xl"
                disabled={assignMutation.isPending}
              >
                {assignMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Linking...
                  </>
                ) : (
                  "Link doctor"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

/* ─────────────────────────── Specializations Dialog ─────────────────────────── */

export function SpecializationsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const queryClient = useQueryClient()

  const specializationsQuery = useQuery({
    queryKey: ["specializations-all"],
    queryFn: getAllSpecializations,
    enabled: open,
  })

  const form = useForm<z.infer<typeof specializationFormSchema>>({
    resolver: zodResolver(specializationFormSchema),
    defaultValues: { name: "", description: "" },
  })

  const watchedName = form.watch("name").trim()
  const debouncedName = useDebounce(watchedName, 250)

  const searchQuery = useQuery({
    queryKey: ["specializations-search", debouncedName],
    queryFn: () => searchSpecializations(debouncedName),
    enabled: open && debouncedName.length > 0,
  })

  const createMutation = useMutation({
    mutationFn: (values: z.infer<typeof specializationFormSchema>) =>
      createSpecialization({
        name: values.name,
        ...(values.description ? { description: values.description } : {}),
      }),
    onSuccess: (res) => {
      toast.success("Specialization Added", {
        description: `${res.data.name} has been added.`,
      })
      form.reset()
      queryClient.invalidateQueries({ queryKey: ["specializations-all"] })
      queryClient.invalidateQueries({ queryKey: ["specializations-search"] })
    },
    onError: (error: Error) => {
      toast.error("Failed to Add Specialization", { description: error.message })
    },
  })

  const allSpecializations = specializationsQuery.data?.data ?? []
  const searchedSpecializations = searchQuery.data?.data ?? []

  const matchingSpecializations = watchedName
    ? (debouncedName === watchedName && !searchQuery.isLoading
        ? searchedSpecializations
        : allSpecializations.filter((s) =>
            s.name.toLowerCase().includes(watchedName.toLowerCase()),
          ))
    : allSpecializations

  const exactMatch = watchedName
    ? allSpecializations.find(
        (s) => s.name.toLowerCase() === watchedName.toLowerCase(),
      ) ??
      searchedSpecializations.find(
        (s) => s.name.toLowerCase() === watchedName.toLowerCase(),
      ) ??
      null
    : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-border p-0 shadow-[0_24px_64px_-24px_rgba(10,22,48,0.45)] sm:max-w-lg">
        <DialogHeader className="flex-row items-start gap-3.5 space-y-0 border-b border-border px-6 pb-5 pt-6 text-left">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/15">
            <BriefcaseMedical className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-1 pr-6">
            <DialogTitle className="font-display text-[17px] font-semibold tracking-[-0.01em]">
              Specializations
            </DialogTitle>
            <DialogDescription className="text-[13px] leading-relaxed">
              Browse available clinical specializations or add a new one before onboarding a doctor.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-5 px-6 py-5">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit((v) => {
                if (exactMatch) return
                createMutation.mutate(v)
              })}
              className="space-y-3 rounded-xl border border-border bg-brand-mist/50 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Add specialization
              </p>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Name <Req />
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Cardiology"
                        className="bg-white"
                        {...field}
                        disabled={createMutation.isPending}
                      />
                    </FormControl>
                    {exactMatch && (
                      <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800">
                        “{exactMatch.name}” is already available.
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Description{" "}
                      <span className="font-normal text-muted-foreground">
                        (optional)
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Diagnosis and treatment of heart disorders"
                        className="bg-white"
                        {...field}
                        disabled={createMutation.isPending || !!exactMatch}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  className="rounded-xl"
                  disabled={createMutation.isPending || !!exactMatch}
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-1.5 h-3.5 w-3.5" />
                      Add specialization
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {watchedName
                ? `Matching available (${matchingSpecializations.length} of ${allSpecializations.length})`
                : `Available (${allSpecializations.length})`}
            </p>
            {specializationsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ) : allSpecializations.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
                No specializations yet.
              </p>
            ) : matchingSpecializations.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border py-5 text-center text-xs text-muted-foreground">
                No existing specialization matches “{watchedName}” — ready to create.
              </p>
            ) : (
              <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-white">
                {matchingSpecializations.map((spec) => {
                  const isExact = exactMatch?.id === spec.id
                  return (
                    <div
                      key={spec.id}
                      className={cn(
                        "flex items-start justify-between gap-2 px-3.5 py-2.5",
                        isExact && "bg-amber-50/70",
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          {spec.name}
                        </p>
                        {spec.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {spec.description}
                          </p>
                        )}
                      </div>
                      {isExact && (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          Already available
                        </span>
                      )}
                    </div>
                  )
                })}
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

/* ─────────────────────────── Doctor Details Dialog ─────────────────────────── */

export function DoctorDetailDialog({
  doctorId,
  open,
  onOpenChange,
  onRequestVideos,
  onRequestUnlink,
}: {
  doctorId: number | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onRequestVideos?: (doctor: Doctor) => void
  onRequestUnlink: (doctor: Doctor) => void
}) {
  const queryClient = useQueryClient()
  const detailAvatarInputRef = useRef<HTMLInputElement>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  const query = useQuery({
    queryKey: ["doctor-detail", doctorId],
    queryFn: () => getDoctorById(doctorId!),
    enabled: open && doctorId !== null,
  })

  const doc = query.data?.data

  const photoMutation = useMutation({
    mutationFn: (profileImage: string | null) =>
      updateDoctorProfileImage(doctorId!, profileImage),
    onSuccess: (_res, nextUrl) => {
      toast.success(
        nextUrl ? "Doctor profile picture updated" : "Profile picture removed",
      )
      queryClient.invalidateQueries({ queryKey: ["doctor-detail", doctorId] })
      queryClient.invalidateQueries({ queryKey: ["doctors-all"] })
      queryClient.invalidateQueries({ queryKey: ["doctors-search"] })
      if (doc?.username) {
        queryClient.invalidateQueries({
          queryKey: ["public-doctor-profile", doc.username],
        })
      }
    },
    onError: (err: Error) => {
      toast.error("Failed to update photo", { description: err.message })
    },
  })

  async function handleDetailAvatarUpload(file: File | undefined) {
    if (!file || !doctorId) return
    setUploadingAvatar(true)
    try {
      const uploaded = await uploadDoctorProfileImage(file, doctorId)
      await photoMutation.mutateAsync(uploaded.data.url)
    } catch (err: unknown) {
      toast.error("Photo upload failed", {
        description: err instanceof Error ? err.message : "Could not upload photo",
      })
    } finally {
      setUploadingAvatar(false)
      if (detailAvatarInputRef.current) detailAvatarInputRef.current.value = ""
    }
  }

  // Deduplicate patients returned across multiple patientConditions.
  const uniquePatients = Array.from(
    new Map(
      (doc?.patientConditions ?? []).map((pc) => [pc.patient.id, pc.patient]),
    ).values(),
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-border p-0 shadow-[0_24px_64px_-24px_rgba(10,22,48,0.45)] sm:max-w-xl">
        <DialogHeader className="border-b border-border px-6 pb-5 pt-6 text-left">
          {query.isLoading || !doc ? (
            <div className="flex items-center gap-3.5">
              <Skeleton className="h-11 w-11 rounded-full" />
              <div className="space-y-2">
                <DialogTitle className="sr-only">Doctor details</DialogTitle>
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3.5 pr-6">
              <input
                ref={detailAvatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="hidden"
                onChange={(e) => handleDetailAvatarUpload(e.target.files?.[0])}
              />
              {doc.profileImage ? (
                <img
                  src={doc.profileImage}
                  alt={doc.name}
                  className="h-12 w-12 shrink-0 rounded-full border border-border object-cover"
                />
              ) : (
                <InitialsAvatar name={doc.name} className="h-12 w-12 text-sm" />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="font-display text-[18px] font-semibold tracking-[-0.01em]">
                    {doc.name}
                  </DialogTitle>
                  <StatusPill tone="info">
                    {doc.specialization?.name}
                  </StatusPill>
                </div>
                <DialogDescription className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
                  <span className="font-mono">@{doc.username}</span>
                  <span>·</span>
                  <span>{GENDER_LABELS[doc.gender]}</span>
                  <span>·</span>
                  <span>
                    {doc.yoe} {doc.yoe === 1 ? "yr" : "yrs"} experience
                  </span>
                </DialogDescription>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 rounded-lg bg-white px-2.5 text-[11px]"
                    disabled={uploadingAvatar || photoMutation.isPending}
                    onClick={() => detailAvatarInputRef.current?.click()}
                  >
                    {uploadingAvatar || photoMutation.isPending ? (
                      <>
                        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Camera className="mr-1 h-3 w-3" />
                        {doc.profileImage ? "Change photo" : "Upload photo"}
                      </>
                    )}
                  </Button>
                  {doc.profileImage && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 rounded-lg px-2 text-[11px] text-red-600 hover:bg-red-50"
                      disabled={uploadingAvatar || photoMutation.isPending}
                      onClick={() => photoMutation.mutate(null)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogHeader>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-5">
          {query.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : query.isError ? (
            <p className="text-sm text-red-600">
              {(query.error as Error)?.message || "Failed to load doctor details."}
            </p>
          ) : doc ? (
            <>
              {doc.about && (
                <div className="rounded-xl border border-border bg-brand-mist/50 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    About
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                    {doc.about}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InfoTile
                  icon={FileBadge2}
                  label="Registration no."
                  value={doc.registrationNumber}
                  mono
                />
                <InfoTile
                  icon={IndianRupee}
                  label="Consultation fee"
                  value={
                    doc.consultationFee !== null &&
                    doc.consultationFee !== undefined
                      ? `₹${doc.consultationFee.toLocaleString("en-IN")}`
                      : "Not set"
                  }
                />
                <InfoTile
                  icon={Mail}
                  label="Contact email"
                  value={doc.contactEmail}
                />
                <InfoTile
                  icon={Phone}
                  label="Contact number"
                  value={doc.contactNumber}
                  mono
                />
              </div>

              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Award className="h-3.5 w-3.5" /> Qualifications
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {doc.education.map((edu) => (
                    <span
                      key={edu}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-mist px-2.5 py-1 text-xs font-medium text-foreground ring-1 ring-inset ring-border"
                    >
                      <BadgeCheck className="h-3 w-3 text-brand-blue" />
                      {edu}
                    </span>
                  ))}
                </div>
              </div>

              {doc.languages.length > 0 && (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Languages className="h-3.5 w-3.5" /> Languages
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {doc.languages.map((lang) => (
                      <span
                        key={lang}
                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-inset ring-border"
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 border-t border-border pt-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Users className="h-3.5 w-3.5" /> Active patients at your hospital ({uniquePatients.length})
                </p>
                {uniquePatients.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No patients assigned to this doctor at your hospital yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {uniquePatients.map((p) => (
                      <span
                        key={p.id}
                        className="inline-flex items-center gap-1.5 rounded-full bg-brand-mist px-3 py-1 text-xs font-medium text-foreground ring-1 ring-inset ring-border"
                      >
                        {p.name}
                        <span className="font-mono text-muted-foreground">
                          #{p.id}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border bg-brand-mist/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          {doc ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl border-red-200 bg-white text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => {
                  onOpenChange(false)
                  onRequestUnlink(doc)
                }}
              >
                <Unlink className="mr-1.5 h-3.5 w-3.5" />
                Unlink from hospital
              </Button>
              {onRequestVideos && (
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl bg-white"
                  onClick={() => {
                    onOpenChange(false)
                    onRequestVideos(doc)
                  }}
                >
                  <Film className="mr-1.5 h-3.5 w-3.5 text-brand-blue" />
                  Health Tip Videos
                </Button>
              )}
            </div>
          ) : (
            <span />
          )}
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

function InfoTile({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </p>
      <p
        className={cn(
          "mt-1 truncate text-sm font-medium text-foreground",
          mono && "font-mono tabular-nums",
        )}
      >
        {value}
      </p>
    </div>
  )
}

/* ─────────────────────────── Unlink Confirmation ─────────────────────────── */

export function UnlinkDoctorAlert({
  doctor,
  open,
  onOpenChange,
  onSuccess,
}: {
  doctor: Doctor | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}) {
  const unlinkMutation = useMutation({
    mutationFn: (doctorId: number) => removeDoctor(doctorId),
    onSuccess: () => {
      toast.success("Doctor Unlinked", {
        description: `${doctor?.name || "Doctor"} has been unlinked from your hospital.`,
      })
      onOpenChange(false)
      onSuccess()
    },
    onError: (error: Error) => {
      toast.error("Failed to Unlink Doctor", { description: error.message })
    },
  })

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Unlink {doctor?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This removes the affiliation between <strong>{doctor?.name}</strong> (@
            {doctor?.username}) and your hospital. Their doctor account and other hospital affiliations remain unaffected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={unlinkMutation.isPending}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={unlinkMutation.isPending || !doctor}
            onClick={(e) => {
              e.preventDefault()
              if (doctor) unlinkMutation.mutate(doctor.id)
            }}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            {unlinkMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Unlinking...
              </>
            ) : (
              "Unlink doctor"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
