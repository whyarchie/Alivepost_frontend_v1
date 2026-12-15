"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { Building2 } from "lucide-react"

import { getPublicHospitalProfile } from "@/lib/api"
import { BookAppointmentPageView } from "@/components/hospital/book-appointment-form"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

function HospitalBookContent() {
  const params = useParams<{ identifier: string }>()
  const searchParams = useSearchParams()
  const identifier = params?.identifier
    ? decodeURIComponent(params.identifier)
    : ""

  const rawDoctorId = searchParams.get("doctorId")
  const initialDoctorId =
    rawDoctorId && /^\d+$/.test(rawDoctorId) ? Number(rawDoctorId) : null

  const query = useQuery({
    queryKey: ["public-hospital-profile", identifier],
    queryFn: () => getPublicHospitalProfile(identifier),
    enabled: Boolean(identifier),
  })

  const hospital = query.data?.data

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

  if (query.isError || !hospital) {
    return (
      <div className="bg-[#F7F9FC] pb-28 pt-36 md:pt-44">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <Building2 className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#0A1630]">
            Hospital not found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            We couldn&apos;t load booking details for{" "}
            <span className="font-medium text-[#0A1630]">
              {identifier || "this hospital"}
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

  return (
    <BookAppointmentPageView
      backHref={`/hospital/${encodeURIComponent(hospital.userId || String(hospital.id))}`}
      backLabel={`Back to ${hospital.name}`}
      heading={`Book at ${hospital.name}`}
      subheading="Choose a preferred doctor (optional) or leave it open so the hospital assigns the right specialist."
      hospitals={[
        {
          id: hospital.id,
          userId: hospital.userId,
          name: hospital.name,
          address: hospital.address,
          helplineNumber: hospital.helplineNumber,
        },
      ]}
      doctors={hospital.doctors}
      initialHospitalId={hospital.id}
      initialDoctorId={initialDoctorId}
    />
  )
}

export default function HospitalBookPage() {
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
      <HospitalBookContent />
    </Suspense>
  )
}
