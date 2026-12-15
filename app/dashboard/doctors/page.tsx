"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  BriefcaseMedical,
  ExternalLink,
  Eye,
  Film,
  Link2,
  Plus,
  SearchX,
  Stethoscope,
  Unlink,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getAllDoctors, searchDoctors, type Doctor } from "@/lib/api"
import {
  InitialsAvatar,
  PageContainer,
  PageHeader,
  StatusPill,
} from "@/components/dashboard/kit"
import {
  CatalogResults,
  CatalogToolbar,
  CountBadge,
} from "@/components/dashboard/catalog/catalog-page"
import {
  AddDoctorDialog,
  AssignDoctorDialog,
  DoctorDetailDialog,
  SpecializationsDialog,
  UnlinkDoctorAlert,
} from "@/components/dashboard/doctors/doctor-dialogs"
import { DoctorVideosDialog } from "@/components/dashboard/doctors/doctor-videos-dialog"

const PAGE_SIZE = 8

export default function DoctorsPage() {
  const queryClient = useQueryClient()
  const [searchValue, setSearchValue] = useState("")
  const [page, setPage] = useState(1)

  const [addOpen, setAddOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignUsername, setAssignUsername] = useState("")
  const [specializationsOpen, setSpecializationsOpen] = useState(false)
  const [detailDoctorId, setDetailDoctorId] = useState<number | null>(null)
  const [videosDoctor, setVideosDoctor] = useState<Doctor | null>(null)
  const [unlinkTarget, setUnlinkTarget] = useState<Doctor | null>(null)

  const trimmedSearch = searchValue.trim()
  const isSearching = trimmedSearch.length > 0

  const allQuery = useQuery({
    queryKey: ["doctors-all"],
    queryFn: () => getAllDoctors(),
  })

  const searchQuery = useQuery({
    queryKey: ["doctors-search", trimmedSearch],
    queryFn: () => searchDoctors(trimmedSearch),
    enabled: isSearching,
  })

  function refreshDoctors() {
    queryClient.invalidateQueries({ queryKey: ["doctors-all"] })
    queryClient.invalidateQueries({ queryKey: ["doctors-search"] })
    queryClient.invalidateQueries({ queryKey: ["doctor-search"] })
  }

  function handleSwitchToAssign(username?: string) {
    setAssignUsername(username?.trim() ?? "")
    setAssignOpen(true)
  }

  const activeQuery = isSearching ? searchQuery : allQuery
  const doctors = activeQuery.data?.data ?? []

  const totalPages = Math.max(1, Math.ceil(doctors.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedDoctors = doctors.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  useEffect(() => {
    setPage(1)
  }, [trimmedSearch, doctors.length])

  const totalDoctors = allQuery.data?.data?.length

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Clinical setup"
        title={
          <>
            Doctors
            <CountBadge count={totalDoctors} loading={allQuery.isLoading} />
          </>
        }
        description="Manage doctors affiliated with your hospital, create new doctor accounts, or link existing ones."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              className="h-10 gap-1.5 rounded-xl bg-white px-3.5"
              onClick={() => setSpecializationsOpen(true)}
            >
              <BriefcaseMedical className="h-4 w-4 text-muted-foreground" />
              Specializations
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 gap-1.5 rounded-xl bg-white px-3.5"
              onClick={() => {
                setAssignUsername("")
                setAssignOpen(true)
              }}
            >
              <Link2 className="h-4 w-4 text-muted-foreground" />
              Link existing
            </Button>
            <Button
              type="button"
              className="h-10 gap-1.5 rounded-xl px-4 shadow-sm"
              onClick={() => setAddOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Add doctor
            </Button>
          </>
        }
      />

      <CatalogToolbar
        value={searchValue}
        onChange={setSearchValue}
        placeholder="Search doctors by name or username..."
        resultLabel={
          isSearching && !activeQuery.isLoading
            ? `${doctors.length} ${doctors.length === 1 ? "result" : "results"} for “${trimmedSearch}”`
            : undefined
        }
      />

      <CatalogResults
        loading={activeQuery.isLoading}
        isEmpty={doctors.length === 0}
        empty={
          isSearching
            ? {
                icon: SearchX,
                title: "No doctors found",
                description: `Nothing matches “${trimmedSearch}”. Try a different name or username.`,
              }
            : {
                icon: Stethoscope,
                title: "No doctors yet",
                description:
                  "Create a new doctor account or link an existing doctor to start assigning patients.",
                action: (
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      variant="outline"
                      className="rounded-xl bg-white"
                      onClick={() => setAssignOpen(true)}
                    >
                      <Link2 className="mr-1.5 h-4 w-4" />
                      Link existing doctor
                    </Button>
                    <Button
                      className="rounded-xl"
                      onClick={() => setAddOpen(true)}
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      Add doctor
                    </Button>
                  </div>
                ),
              }
        }
        page={currentPage}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        total={doctors.length}
        noun={doctors.length === 1 ? "doctor" : "doctors"}
        onPageChange={setPage}
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Doctor</TableHead>
              <TableHead>Specialization &amp; Qualifications</TableHead>
              <TableHead className="hidden md:table-cell">Reg. No.</TableHead>
              <TableHead className="hidden lg:table-cell">Contact</TableHead>
              <TableHead className="hidden sm:table-cell text-right">
                Fee
              </TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagedDoctors.map((doc) => (
              <TableRow
                key={doc.id}
                className="cursor-pointer"
                onClick={() => setDetailDoctorId(doc.id)}
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    {doc.profileImage ? (
                      <img
                        src={doc.profileImage}
                        alt={doc.name}
                        className="h-9 w-9 shrink-0 rounded-full border border-border object-cover"
                      />
                    ) : (
                      <InitialsAvatar name={doc.name} />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {doc.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="font-mono">@{doc.username}</span>
                        <span>·</span>
                        <span>
                          {doc.yoe} {doc.yoe === 1 ? "yr" : "yrs"} exp
                        </span>
                      </div>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="whitespace-normal">
                  <div className="flex flex-col items-start gap-1.5">
                    {doc.specialization?.name && (
                      <StatusPill tone="info">
                        {doc.specialization.name}
                      </StatusPill>
                    )}
                    {doc.education?.length > 0 && (
                      <p className="text-xs font-medium text-muted-foreground">
                        {doc.education.join(", ")}
                      </p>
                    )}
                  </div>
                </TableCell>

                <TableCell className="hidden font-mono text-xs text-slate-600 md:table-cell">
                  {doc.registrationNumber || "—"}
                </TableCell>

                <TableCell className="hidden lg:table-cell">
                  <div className="min-w-0 text-xs">
                    <p className="truncate text-foreground">
                      {doc.contactEmail}
                    </p>
                    <p className="mt-0.5 font-mono tabular-nums text-muted-foreground">
                      {doc.contactNumber}
                    </p>
                  </div>
                </TableCell>

                <TableCell className="hidden text-right font-mono text-xs tabular-nums text-foreground sm:table-cell">
                  {doc.consultationFee !== null &&
                  doc.consultationFee !== undefined
                    ? `₹${doc.consultationFee.toLocaleString("en-IN")}`
                    : "—"}
                </TableCell>

                <TableCell
                  className="text-right"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex items-center justify-end gap-1">
                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <Link
                        href={`/doctor/${encodeURIComponent(doc.username)}`}
                        target="_blank"
                      >
                        <ExternalLink className="mr-1 h-3.5 w-3.5" />
                        Public
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => setVideosDoctor(doc)}
                    >
                      <Film className="mr-1 h-3.5 w-3.5" />
                      Videos
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => setDetailDoctorId(doc.id)}
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" />
                      Details
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-8 rounded-lg px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setUnlinkTarget(doc)}
                      aria-label={`Unlink ${doc.name}`}
                    >
                      <Unlink className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CatalogResults>

      <AddDoctorDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSuccess={refreshDoctors}
        onSwitchToAssign={handleSwitchToAssign}
      />

      <AssignDoctorDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        initialUsername={assignUsername}
        onSuccess={refreshDoctors}
      />

      <SpecializationsDialog
        open={specializationsOpen}
        onOpenChange={setSpecializationsOpen}
      />

      <DoctorDetailDialog
        doctorId={detailDoctorId}
        open={detailDoctorId !== null}
        onOpenChange={(open) => {
          if (!open) setDetailDoctorId(null)
        }}
        onRequestVideos={(doc) => setVideosDoctor(doc)}
        onRequestUnlink={(doc) => setUnlinkTarget(doc)}
      />

      <DoctorVideosDialog
        doctor={videosDoctor}
        open={videosDoctor !== null}
        onOpenChange={(open) => {
          if (!open) setVideosDoctor(null)
        }}
      />

      <UnlinkDoctorAlert
        doctor={unlinkTarget}
        open={unlinkTarget !== null}
        onOpenChange={(open) => {
          if (!open) setUnlinkTarget(null)
        }}
        onSuccess={refreshDoctors}
      />
    </PageContainer>
  )
}
