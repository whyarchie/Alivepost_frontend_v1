"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { Stethoscope } from "lucide-react"

import { getPublicDoctorProfile } from "@/lib/api"
import { BookAppointmentPageView } from "@/components/hospital/book-appointment-form"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

function DoctorBookContent() {
  const params = useParams<{ username: string }>()
  const searchParams = useSearchParams()
  const username = params?.username ? decodeURIComponent(params.username) : ""

  const rawHospitalId = searchParams.get("hospitalId")
  const initialHospitalId =
    rawHospitalId && /^\d+$/.test(rawHospitalId) ? Number(rawHospitalId) : null

  const query = useQuery({
    queryKey: ["public-doctor-profile", username],
    queryFn: () => getPublicDoctorProfile(username),
    enabled: Boolean(username),
  })

  const doctor = query.data?.data

  if (query.isLoading) {
    return (
      <div className="bg-[#F7F9FC] pb-24 pt-32 md:pt-38">
        <div className="mx-auto max-w-5xl space-y-6 px-4 md:px-6">
          <Skeleton className="h-6 w-40" />
          <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
            <Skeleton className="h-[520px] w-full rounded-3xl" />
            <Skeleton className="h-64 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    )
  }

  if (query.isError || !doctor) {
    return (
      <div className="bg-[#F7F9FC] pb-28 pt-36 md:pt-44">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <Stethoscope className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#0A1630]">
            Doctor not found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            We couldn&apos;t load booking details for{" "}
            <span className="font-medium text-[#0A1630]">
              @{username || "unknown"}
            </span>
            .
          </p>
          <Button asChild className="mt-6 rounded-full bg-[#0A1630] hover:bg-[#0B2E6B]">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (doctor.hospitals.length === 0) {
    return (
      <div className="bg-[#F7F9FC] pb-28 pt-36 md:pt-44">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <Stethoscope className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#0A1630]">
            No affiliated hospital available for booking
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {doctor.name} currently has no partner hospital linked for online booking.
          </p>
          <Button asChild className="mt-6 rounded-full bg-[#0A1630] hover:bg-[#0B2E6B]">
            <Link href={`/doctor/${encodeURIComponent(doctor.username)}`}>
              Back to {doctor.name}
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <BookAppointmentPageView
      backHref={`/doctor/${encodeURIComponent(doctor.username)}`}
      backLabel={`Back to ${doctor.name}`}
      heading={`Book with ${doctor.name}`}
      subheading="Your selected doctor is pre-filled. Choose your hospital, preferred date, and time slot."
      hospitals={doctor.hospitals}
      initialHospitalId={
        initialHospitalId ??
        (doctor.hospitals.length === 1 ? doctor.hospitals[0].id : null)
      }
      lockedDoctor={{
        id: doctor.id,
        name: doctor.name,
        username: doctor.username,
        yoe: doctor.yoe,
        education: doctor.education,
        consultationFee: doctor.consultationFee,
        specialization: doctor.specialization,
      }}
    />
  )
}

export default function DoctorBookPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[#F7F9FC] pb-24 pt-32 md:pt-38">
          <div className="mx-auto max-w-5xl px-4 md:px-6">
            <Skeleton className="h-[520px] w-full rounded-3xl" />
          </div>
        </div>
      }
    >
      <DoctorBookContent />
    </Suspense>
  )
}
