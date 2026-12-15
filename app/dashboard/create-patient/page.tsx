"use client"

import { useEffect } from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import {
    UserPlus, Phone, Loader2, FileText, UserRound, Contact, IdCard, RotateCcw,
    ShieldCheck, MessageSquareText, CalendarHeart, Droplet,
} from "lucide-react"
import { useMutation } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { differenceInYears, format } from "date-fns"

import { Button } from "@/components/ui/button"
import {
    Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { createPatient } from "@/lib/api"
import { PageContainer, PageHeader, Panel, InitialsAvatar } from "@/components/dashboard/kit"
import {
    fieldInput, fieldSelect, fieldMessage, IconField, SummaryRow, CheckItem, FormActionBar,
} from "@/components/dashboard/forms/form-kit"

const formSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters."),
    dateOfBirth: z.string().min(1, "Date of birth is required."),
    bloodGroup: z.string({ required_error: "Please select a blood group." }),
    gender: z.enum(["MALE", "FEMALE", "OTHER"], { required_error: "Please select a gender." }),
    mobileNumber: z.string().min(10, "Mobile number must be at least 10 characters."),
    idType: z.string().optional(),
    idNumber: z.string().optional(),
})

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
const GENDERS = [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
    { value: "OTHER", label: "Other" },
] as const
const ID_TYPES = [
    { value: "AADHAR", label: "Aadhar Card" },
    { value: "PASSPORT", label: "Passport" },
    { value: "DRIVING_LICENSE", label: "Driving License" },
    { value: "ABHA_ID", label: "ABHA ID" },
]

/** Segmented single-choice control (used for gender / blood group). */
function ChoiceGroup({
    options, value, onChange, disabled, columns, invalid, ...rest
}: Omit<React.ComponentProps<"div">, "onChange"> & {
    options: readonly { value: string; label: string }[]
    value?: string
    onChange: (v: string) => void
    disabled?: boolean
    columns: string
    invalid?: boolean
}) {
    return (
        <div
            {...rest}
            role="radiogroup"
            className={cn("grid gap-2", columns)}
        >
            {options.map((o) => {
                const active = value === o.value
                return (
                    <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={disabled}
                        onClick={() => onChange(o.value)}
                        className={cn(
                            "h-11 rounded-xl border text-sm font-medium tabular-nums transition-all outline-none",
                            "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50",
                            active
                                ? "border-brand-navy bg-brand-navy text-white shadow-sm"
                                : "border-border bg-white text-slate-700 hover:border-slate-300 hover:bg-brand-mist",
                            !active && invalid && "border-red-300"
                        )}
                    >
                        {o.label}
                    </button>
                )
            })}
        </div>
    )
}

export default function CreatePatient() {
    const router = useRouter()
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: "",
            mobileNumber: "",
            dateOfBirth: "",
            bloodGroup: "",
            gender: undefined,
            idType: "",
            idNumber: "",
        },
    })

    useEffect(() => {
        const params = new URLSearchParams(window.location.search)
        const prefillName = params.get("name")?.trim()
        const prefillMobile = params.get("mobile")?.trim()
        if (prefillName && !form.getValues("name")) {
            form.setValue("name", prefillName)
        }
        if (prefillMobile && !form.getValues("mobileNumber")) {
            form.setValue("mobileNumber", prefillMobile)
        }
    }, [form])

    const mutation = useMutation({
        mutationFn: (values: z.infer<typeof formSchema>) =>
            createPatient({
                name: values.name,
                dateOfBirth: new Date(values.dateOfBirth).toISOString(),
                bloodGroup: values.bloodGroup,
                gender: values.gender,
                mobileNumber: values.mobileNumber,
                idType: values.idType || undefined,
                idNumber: values.idNumber || undefined,
            }),
        onSuccess: (data, variables) => {
            toast.success("Patient Created", {
                description: `Patient ${data?.data?.name || ""} has been successfully registered.`,
            })
            form.reset()
            // Open the newly created patient's profile (the patients page loads a
            // profile by mobile number).
            router.push(`/dashboard/patients?mobile=${encodeURIComponent(variables.mobileNumber)}`)
        },
        onError: (error: Error) => {
            toast.error("Failed to Create Patient", {
                description: error.message || "Please check the details and try again.",
            })
        },
    })

    function onSubmit(values: z.infer<typeof formSchema>) {
        mutation.mutate(values)
    }

    const pending = mutation.isPending
    const v = form.watch()
    const dob = v.dateOfBirth ? new Date(v.dateOfBirth) : null
    const validDob = dob && !isNaN(dob.getTime())
    const age = validDob ? differenceInYears(new Date(), dob) : null
    const genderLabel = GENDERS.find((g) => g.value === v.gender)?.label
    const idLabel = ID_TYPES.find((t) => t.value === v.idType)?.label
    const required = [
        (v.name ?? "").trim().length >= 2,
        !!v.dateOfBirth,
        !!v.gender,
        !!v.bloodGroup,
        (v.mobileNumber ?? "").length >= 10,
    ]
    const doneCount = required.filter(Boolean).length

    return (
        <PageContainer className="pb-0 md:pb-0">
            <PageHeader
                eyebrow="Patient care"
                title="Enroll patient"
                description="Register a new patient so you can attach conditions, medicines and automated follow-up calls."
            />

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
                    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                        {/* ── Form sections ── */}
                        <div className="flex min-w-0 flex-col gap-6">
                            <Panel
                                icon={UserRound}
                                title="Personal details"
                                description="As they appear on the patient's records."
                            >
                                <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem className="md:col-span-2">
                                                <FormLabel>Full name</FormLabel>
                                                <FormControl>
                                                    <IconField icon={UserPlus}>
                                                        <Input placeholder="e.g. Priya Sharma" autoComplete="off" className={cn(fieldInput, "pl-10")} {...field} disabled={pending} />
                                                    </IconField>
                                                </FormControl>
                                                <FormMessage className={fieldMessage} />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="dateOfBirth"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Date of birth</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        type="date"
                                                        max={new Date().toISOString().split("T")[0]}
                                                        min="1900-01-01"
                                                        className={cn(fieldInput, "block", !field.value && "text-slate-400")}
                                                        disabled={pending}
                                                        {...field}
                                                    />
                                                </FormControl>
                                                {age !== null && age >= 0 && !form.formState.errors.dateOfBirth && (
                                                    <FormDescription className="text-[13px]">{age} years old</FormDescription>
                                                )}
                                                <FormMessage className={fieldMessage} />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="gender"
                                        render={({ field, fieldState }) => (
                                            <FormItem>
                                                <FormLabel>Gender</FormLabel>
                                                <FormControl>
                                                    <ChoiceGroup
                                                        options={GENDERS}
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                        disabled={pending}
                                                        invalid={!!fieldState.error}
                                                        columns="grid-cols-3"
                                                    />
                                                </FormControl>
                                                <FormMessage className={fieldMessage} />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="bloodGroup"
                                        render={({ field, fieldState }) => (
                                            <FormItem className="md:col-span-2">
                                                <FormLabel>Blood group</FormLabel>
                                                <FormControl>
                                                    <ChoiceGroup
                                                        options={BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg }))}
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                        disabled={pending}
                                                        invalid={!!fieldState.error}
                                                        columns="grid-cols-4 sm:grid-cols-8"
                                                    />
                                                </FormControl>
                                                <FormMessage className={fieldMessage} />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </Panel>

                            <Panel
                                icon={Contact}
                                title="Contact"
                                description="Follow-up calls and messages go to this number. It's also used to look the patient up."
                            >
                                <FormField
                                    control={form.control}
                                    name="mobileNumber"
                                    render={({ field }) => (
                                        <FormItem className="md:max-w-[calc(50%-10px)]">
                                            <FormLabel>Mobile number</FormLabel>
                                            <FormControl>
                                                <IconField icon={Phone}>
                                                    <Input placeholder="9876543210" inputMode="tel" autoComplete="off" className={cn(fieldInput, "pl-10 tabular-nums")} {...field} disabled={pending} />
                                                </IconField>
                                            </FormControl>
                                            <FormMessage className={fieldMessage} />
                                        </FormItem>
                                    )}
                                />
                            </Panel>

                            <Panel
                                icon={IdCard}
                                title="Identification"
                                description="Optional — helps match records across hospitals."
                                action={<span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">Optional</span>}
                            >
                                <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="idType"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>ID type</FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value ?? ""} disabled={pending}>
                                                    <FormControl>
                                                        <SelectTrigger className={fieldSelect}>
                                                            <SelectValue placeholder="Select ID type" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {ID_TYPES.map((t) => (
                                                            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage className={fieldMessage} />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="idNumber"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>ID number</FormLabel>
                                                <FormControl>
                                                    <IconField icon={FileText}>
                                                        <Input placeholder="Enter ID number" autoComplete="off" className={cn(fieldInput, "pl-10")} {...field} disabled={pending} />
                                                    </IconField>
                                                </FormControl>
                                                <FormMessage className={fieldMessage} />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </Panel>
                        </div>

                        {/* ── Live preview ── */}
                        <aside className="hidden lg:sticky lg:top-20 lg:flex lg:flex-col lg:gap-4">
                            <Panel title="Preview" description="How this patient will appear in your list.">
                                <div className="flex items-center gap-3 rounded-xl bg-brand-mist p-3 ring-1 ring-border">
                                    <InitialsAvatar name={v.name || undefined} className="h-11 w-11 text-sm" />
                                    <div className="min-w-0">
                                        <p className={cn("truncate font-semibold", v.name ? "text-foreground" : "text-slate-400")}>
                                            {v.name || "New patient"}
                                        </p>
                                        <p className="truncate text-[13px] text-muted-foreground tabular-nums">
                                            {v.mobileNumber || "No mobile number yet"}
                                        </p>
                                    </div>
                                </div>
                                <dl className="mt-3 divide-y divide-border">
                                    <SummaryRow
                                        label={<span className="inline-flex items-center gap-1.5"><CalendarHeart className="h-3.5 w-3.5" />Born</span>}
                                        value={validDob ? `${format(dob!, "d MMM yyyy")}${age !== null && age >= 0 ? ` · ${age}y` : ""}` : "—"}
                                        muted={!validDob}
                                    />
                                    <SummaryRow label="Gender" value={genderLabel ?? "—"} muted={!genderLabel} />
                                    <SummaryRow
                                        label={<span className="inline-flex items-center gap-1.5"><Droplet className="h-3.5 w-3.5" />Blood group</span>}
                                        value={v.bloodGroup || "—"}
                                        muted={!v.bloodGroup}
                                    />
                                    <SummaryRow
                                        label="ID"
                                        value={idLabel ? `${idLabel}${v.idNumber ? ` · ${v.idNumber}` : ""}` : "—"}
                                        muted={!idLabel}
                                    />
                                </dl>
                            </Panel>

                            <Panel>
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold text-foreground">Required fields</p>
                                    <span className="text-xs font-medium tabular-nums text-muted-foreground">{doneCount}/5</span>
                                </div>
                                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary">
                                    <div
                                        className="h-full rounded-full bg-brand-green transition-all duration-300"
                                        style={{ width: `${(doneCount / 5) * 100}%` }}
                                    />
                                </div>
                                <ul className="mt-4 space-y-2.5">
                                    <CheckItem ok={required[0]}>Full name</CheckItem>
                                    <CheckItem ok={required[1]}>Date of birth</CheckItem>
                                    <CheckItem ok={required[2]}>Gender</CheckItem>
                                    <CheckItem ok={required[3]}>Blood group</CheckItem>
                                    <CheckItem ok={required[4]}>Mobile number</CheckItem>
                                </ul>
                            </Panel>

                            <div className="rounded-2xl border border-brand-blue/15 bg-brand-blue/[0.04] p-5">
                                <p className="text-sm font-semibold text-foreground">What happens next</p>
                                <ul className="mt-3 space-y-3 text-[13px] text-muted-foreground">
                                    <li className="flex gap-2.5">
                                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                                        You&apos;ll land on the patient&apos;s profile to add a condition.
                                    </li>
                                    <li className="flex gap-2.5">
                                        <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                                        Add medicines and follow-up questions to start automated check-ins.
                                    </li>
                                </ul>
                            </div>
                        </aside>
                    </div>

                    <FormActionBar hint={<>Fields without &ldquo;Optional&rdquo; are required.</>}>
                        <Button
                            type="button"
                            variant="ghost"
                            className="hidden h-11 rounded-xl px-4 text-muted-foreground sm:inline-flex"
                            onClick={() => form.reset()}
                            disabled={pending}
                        >
                            <RotateCcw className="h-4 w-4" /> Reset
                        </Button>
                        <Button asChild type="button" variant="outline" className="h-11 rounded-xl px-5">
                            <Link href="/dashboard/patients">Cancel</Link>
                        </Button>
                        <Button type="submit" className="h-11 rounded-xl px-6 font-semibold shadow-sm" disabled={pending}>
                            {pending ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Registering...
                                </>
                            ) : (
                                <>
                                    <UserPlus className="h-4 w-4" />
                                    Register patient
                                </>
                            )}
                        </Button>
                    </FormActionBar>
                </form>
            </Form>
        </PageContainer>
    )
}
