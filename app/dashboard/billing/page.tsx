"use client"

import { useQuery } from "@tanstack/react-query"
import { AlertCircle, CalendarDays, Info, ReceiptIndianRupee, Wallet } from "lucide-react"

import { AddBalanceCard } from "@/components/add-balance-card"
import { Skeleton } from "@/components/ui/skeleton"
import { PageContainer, PageHeader, Panel } from "@/components/dashboard/kit"
import { getHospitalMe } from "@/lib/api"

function rupees(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
}

export default function BillingPage() {
  // Wallet balance and per-day pricing straight from the backend; the query is
  // invalidated after a successful top-up so the balance refreshes in place.
  const hospitalQuery = useQuery({
    queryKey: ["hospital-me"],
    queryFn: getHospitalMe,
  })

  const hospital = hospitalQuery.data?.data

  // How many patient-days the current balance pays for at the full per-day rate.
  const patientDays =
    hospital && hospital.perDayPatientCost > 0
      ? Math.floor(hospital.balance / 100 / hospital.perDayPatientCost)
      : null

  const exampleTotal = hospital ? hospital.perDayPatientCost * 10 : 0

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Account"
        title="Billing & wallet"
        description="Add funds to your hospital wallet to keep patient monitoring running."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          {/* Balance hero */}
          <section className="relative overflow-hidden rounded-2xl bg-brand-navy p-6 text-white shadow-[0_20px_48px_-24px_rgba(10,22,48,0.6)] md:p-8">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-brand-blue/30 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-brand-green/15 blur-3xl"
            />
            <div className="relative">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Wallet className="h-[18px] w-[18px]" />
                </span>
                <span className="text-sm font-medium text-white/70">Wallet balance</span>
              </div>

              {hospitalQuery.isLoading ? (
                <>
                  <Skeleton className="mt-6 h-12 w-64 bg-white/10" />
                  <Skeleton className="mt-6 h-16 w-full bg-white/10" />
                </>
              ) : hospitalQuery.isError ? (
                <p className="mt-6 flex items-center gap-2 text-sm text-red-200">
                  <AlertCircle className="h-4 w-4" />
                  Could not load your wallet. Please refresh the page.
                </p>
              ) : hospital ? (
                <>
                  <p className="font-display mt-5 text-[34px] sm:text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums md:text-[52px]">
                    {rupees(hospital.balance)}
                  </p>
                  <p className="mt-2 text-sm text-white/60">Available for new patient enrollments</p>

                  <dl className="mt-7 grid gap-px overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/10 sm:grid-cols-2">
                    <div className="bg-brand-navy/60 px-4 py-3.5">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-white/60">
                        <ReceiptIndianRupee className="h-3.5 w-3.5" /> Per-day patient cost
                      </dt>
                      <dd className="mt-1 text-xl font-semibold tabular-nums">
                        ₹{hospital.perDayPatientCost.toLocaleString("en-IN")}
                        <span className="text-sm font-normal text-white/60"> / patient / day</span>
                      </dd>
                    </div>
                    <div className="bg-brand-navy/60 px-4 py-3.5">
                      <dt className="flex items-center gap-1.5 text-xs font-medium text-white/60">
                        <CalendarDays className="h-3.5 w-3.5" /> Balance covers
                      </dt>
                      <dd className="mt-1 text-xl font-semibold tabular-nums">
                        {patientDays !== null ? (
                          <>
                            {patientDays.toLocaleString("en-IN")}
                            <span className="text-sm font-normal text-white/60"> patient-days</span>
                          </>
                        ) : (
                          "—"
                        )}
                      </dd>
                    </div>
                  </dl>
                  {patientDays !== null && (
                    <p className="mt-3 text-xs text-white/50">
                      Patient-days = balance ÷ per-day cost, at the full per-day rate.
                    </p>
                  )}
                </>
              ) : null}
            </div>
          </section>
        </div>

        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <AddBalanceCard />
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          {/* How billing works */}
          <Panel
            icon={Info}
            title="How billing works"
            description="Enrolling a patient costs the per-day rate for every enrolled day."
          >
            <ol className="space-y-4">
              {[
                {
                  title: "Per-day rate",
                  body: hospital
                    ? `Each enrolled patient costs ₹${hospital.perDayPatientCost.toLocaleString("en-IN")} for every day of their enrollment.`
                    : "Each enrolled patient costs the per-day rate for every day of their enrollment.",
                },
                {
                  title: "Half deducted up front",
                  body: "When you enroll a patient, half of the total enrollment cost is deducted from this wallet immediately.",
                },
                {
                  title: "Example",
                  body: hospital
                    ? `A 10-day enrollment costs ₹${exampleTotal.toLocaleString("en-IN")}, so ₹${(exampleTotal / 2).toLocaleString("en-IN")} is deducted from the wallet.`
                    : "A 10-day enrollment costs 10 × the per-day rate; half of that is deducted from the wallet.",
                },
              ].map((step, i) => (
                <li key={step.title} className="flex gap-3.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-mist text-xs font-semibold text-brand-navy ring-1 ring-border">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{step.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

      </div>
    </PageContainer>
  )
}
