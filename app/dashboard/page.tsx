"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { AlertCircle, AlertTriangle, CheckCircle2, ExternalLink, HeartPulse, Search, UserRoundPlus, Users } from "lucide-react"
import { useQuery } from "@tanstack/react-query"

import { getDashboardSummary, getDashboardCharts } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { HospitalOverviewCard } from "@/components/hospital-overview-card"
import { CriticalPatientsCard } from "@/components/critical-patients-card"
import { PageContainer, PageHeader, StatCard } from "@/components/dashboard/kit"
import {
  ActiveConditionsPanel,
  AdherencePanel,
  FollowUpPanel,
  RecoveryTrendPanel,
  TopDiseasesPanel,
} from "@/components/dashboard/home/overview-charts"
import { QuickActionsPanel } from "@/components/dashboard/home/quick-actions"

function greetingFor(hour: number) {
  if (hour < 5) return "Good evening"
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

/** Reads the hospital name + a time-of-day greeting on the client only (avoids hydration mismatch). */
function useGreeting() {
  const [state, setState] = useState<{
    greeting: string
    name: string | null
    profileSlug: string | null
  }>({ greeting: "Welcome back", name: null, profileSlug: null })
  useEffect(() => {
    let name: string | null = null
    let profileSlug: string | null = null
    try {
      const stored = localStorage.getItem("hospitalInfo")
      if (stored) {
        const parsed = JSON.parse(stored)
        name = parsed?.name ?? null
        profileSlug =
          parsed?.userId || (parsed?.id ? String(parsed.id) : null)
      }
    } catch {}
    setState({ greeting: greetingFor(new Date().getHours()), name, profileSlug })
  }, [])
  return state
}

export default function DashboardPage() {
  const { greeting, name, profileSlug } = useGreeting()

  const { data: summaryData, isLoading } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: getDashboardSummary,
  })

  const { data: chartsData, isLoading: chartsLoading } = useQuery({
    queryKey: ["dashboard-charts"],
    queryFn: getDashboardCharts,
  })

  const stats = summaryData?.data || {
    totalPatients: 0,
    activePatients: 0,
    criticalAlerts: 0,
    highRiskPatients: 0,
    recoveredPatients: 0,
  }

  const statsCharts = chartsData?.data || {
    activeConditions: { stable: 0, critical: 0, recovered: 0 },
    medicationAdherence: { taken: 0, missed: 0, complianceRate: 0 },
    topDiseases: [],
    followUpStatuses: [],
    recoveryTrend: [],
  }

  const hasCritical = stats.criticalAlerts > 0
  const hasHighRisk = stats.highRiskPatients > 0

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Overview"
        title={name ? `${greeting}, ${name}` : greeting}
        description="Here's how your patient population is doing today."
        actions={
          <>
            {profileSlug && (
              <Button variant="outline" asChild>
                <Link href={`/hospital/${encodeURIComponent(profileSlug)}`} target="_blank">
                  <ExternalLink className="h-4 w-4" /> Public profile
                </Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link href="/dashboard/patients">
                <Search className="h-4 w-4" /> Find patient
              </Link>
            </Button>
            <Button asChild className="max-sm:hidden">
              <Link href="/dashboard/create-patient">
                <UserRoundPlus className="h-4 w-4" /> Enroll patient
              </Link>
            </Button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 xl:grid-cols-5">
        <StatCard
          label="Total patients"
          value={stats.totalPatients}
          icon={Users}
          tone="info"
          hint="Registered in system"
          href="/dashboard/patients"
          loading={isLoading}
        />
        <StatCard
          label="Active patients"
          value={stats.activePatients}
          icon={HeartPulse}
          tone="success"
          hint="With ongoing conditions"
          href="/dashboard/patients"
          loading={isLoading}
        />
        <StatCard
          label="Critical alerts"
          value={stats.criticalAlerts}
          icon={AlertCircle}
          tone={hasCritical ? "danger" : "neutral"}
          emphasize={hasCritical}
          hint={hasCritical ? "Requiring urgent care" : "None right now"}
          loading={isLoading}
        />
        <StatCard
          label="High-risk patients"
          value={stats.highRiskPatients}
          icon={AlertTriangle}
          tone={hasHighRisk ? "warning" : "neutral"}
          emphasize={hasHighRisk}
          hint={hasHighRisk ? "Need close follow-up" : "None right now"}
          href="/dashboard/high-risk"
          loading={isLoading}
        />
        <StatCard
          label="Recovered patients"
          value={stats.recoveredPatients ?? 0}
          icon={CheckCircle2}
          tone="success"
          hint="Completed recovery"
          href="/dashboard/recovered"
          loading={isLoading}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      {/* AI overview + critical patients / quick actions */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <HospitalOverviewCard />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-1">
          <CriticalPatientsCard />
          <QuickActionsPanel />
        </div>
      </div>

      {/* Clinical snapshot */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        <ActiveConditionsPanel data={statsCharts.activeConditions} loading={chartsLoading} />
        <AdherencePanel data={statsCharts.medicationAdherence} loading={chartsLoading} />
        <FollowUpPanel data={statsCharts.followUpStatuses} loading={chartsLoading} className="md:col-span-2 xl:col-span-1" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <TopDiseasesPanel data={statsCharts.topDiseases} loading={chartsLoading} className="xl:col-span-2" />
        <RecoveryTrendPanel data={statsCharts.recoveryTrend} loading={chartsLoading} className="xl:col-span-3" />
      </div>
    </PageContainer>
  )
}
