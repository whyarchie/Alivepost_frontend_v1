"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { AtSign, SearchX, Stethoscope } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
    Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { toast } from "sonner"
import { createDoctor, searchDoctors, getAllDoctors } from "@/lib/api"
import { InitialsAvatar, PageContainer, PageHeader } from "@/components/dashboard/kit"
import {
    AddDialog, AddDialogBody, AddDialogFooter, CatalogResults, CatalogToolbar, CountBadge, Req,
} from "@/components/dashboard/catalog/catalog-page"

const PAGE_SIZE = 5

const doctorSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    username: z.string().min(3, "Username must be at least 3 characters"),
})

export default function DoctorsPage() {
    const [searchValue, setSearchValue] = useState("")
    const [dialogOpen, setDialogOpen] = useState(false)
    const [page, setPage] = useState(1)

    const isSearching = searchValue.length > 0

    const allQuery = useQuery({
        queryKey: ["doctors-all"],
        queryFn: () => getAllDoctors(),
    })

    const searchQuery = useQuery({
        queryKey: ["doctors-search", searchValue],
        queryFn: () => searchDoctors(searchValue),
        enabled: isSearching,
    })

    const form = useForm<z.infer<typeof doctorSchema>>({
        resolver: zodResolver(doctorSchema),
        defaultValues: { name: "", username: "" },
    })

    const createMutation = useMutation({
        mutationFn: (values: z.infer<typeof doctorSchema>) =>
            createDoctor({ name: values.name, username: values.username }),
        onSuccess: (data) => {
            toast.success("Doctor Created", {
                description: `${data?.data?.name || "Doctor"} has been added.`,
            })
            form.reset()
            setDialogOpen(false)
            allQuery.refetch()
            if (isSearching) searchQuery.refetch()
        },
        onError: (error: Error) => {
            toast.error("Failed to Create Doctor", { description: error.message })
        },
    })

    const activeQuery = isSearching ? searchQuery : allQuery
    const doctors = activeQuery.data?.data || []

    const totalPages = Math.max(1, Math.ceil(doctors.length / PAGE_SIZE))
    const currentPage = Math.min(page, totalPages)
    const pagedDoctors = doctors.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

    // Reset to the first page whenever the result set changes.
    useEffect(() => { setPage(1) }, [searchValue, doctors.length])

    const totalDoctors = allQuery.data?.data?.length

    return (
        <PageContainer>
            <PageHeader
                eyebrow="Clinical setup"
                title={<>Doctors<CountBadge count={totalDoctors} loading={allQuery.isLoading} /></>}
                description="Manage the doctors linked to your hospital."
                actions={
                    <AddDialog
                        open={dialogOpen}
                        onOpenChange={setDialogOpen}
                        triggerLabel="Add doctor"
                        icon={Stethoscope}
                        title="Add a new doctor"
                        description="Enter the doctor's details. They will be linked to your hospital."
                    >
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}>
                                <AddDialogBody>
                                    <FormField control={form.control} name="name" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Full name <Req /></FormLabel>
                                            <FormControl>
                                                <Input placeholder="Dr. Gregory House" required {...field} disabled={createMutation.isPending} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="username" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Username</FormLabel>
                                            <div className="relative">
                                                <AtSign className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                                                <FormControl>
                                                    <Input placeholder="drhouse_01" className="pl-8" {...field} disabled={createMutation.isPending} />
                                                </FormControl>
                                            </div>
                                            <FormDescription className="text-xs">At least 3 characters.</FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </AddDialogBody>
                                <AddDialogFooter pending={createMutation.isPending} submitLabel="Add doctor" />
                            </form>
                        </Form>
                    </AddDialog>
                }
            />

            <CatalogToolbar
                value={searchValue}
                onChange={setSearchValue}
                placeholder="Search doctors by name..."
                resultLabel={isSearching && !activeQuery.isLoading
                    ? `${doctors.length} ${doctors.length === 1 ? "result" : "results"} for “${searchValue}”`
                    : undefined}
            />

            <CatalogResults
                loading={activeQuery.isLoading}
                isEmpty={doctors.length === 0}
                empty={isSearching
                    ? { icon: SearchX, title: "No doctors found", description: `Nothing matches “${searchValue}”. Try a different name.` }
                    : { icon: Stethoscope, title: "No doctors yet", description: "Add your first doctor to start assigning patients." }}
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
                            <TableHead>Username</TableHead>
                            <TableHead className="text-right">ID</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pagedDoctors.map((doc: any) => (
                            <TableRow key={doc.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <InitialsAvatar name={doc.name} />
                                        <span className="font-medium text-foreground">{doc.name}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <span className="inline-flex items-center rounded-md bg-brand-mist px-2 py-0.5 font-mono text-xs text-slate-600 ring-1 ring-inset ring-border">
                                        @{doc.username}
                                    </span>
                                </TableCell>
                                <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">#{doc.id}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CatalogResults>
        </PageContainer>
    )
}
