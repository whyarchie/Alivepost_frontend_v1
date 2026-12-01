"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Microscope, SearchX } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
    Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { searchDisease, createDisease, getAllDiseases } from "@/lib/api"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { IconTile, PageContainer, PageHeader, StatusPill } from "@/components/dashboard/kit"
import {
    AddDialog, AddDialogBody, AddDialogFooter, CatalogResults, CatalogToolbar, CountBadge, Req,
} from "@/components/dashboard/catalog/catalog-page"

const PAGE_SIZE = 5

const diseaseSchema = z.object({
    name: z.string().min(1, "Disease name is required"),
    type: z.enum(["CHRONIC", "ACUTE"], { required_error: "Select a type" }),
    description: z.string().optional(),
})

export default function DiseasesPage() {
    const [searchValue, setSearchValue] = useState("")
    const [dialogOpen, setDialogOpen] = useState(false)
    const [page, setPage] = useState(1)

    const isSearching = searchValue.length > 0

    const allQuery = useQuery({
        queryKey: ["disease-all"],
        queryFn: () => getAllDiseases(),
    })

    const searchQuery = useQuery({
        queryKey: ["disease-search", searchValue],
        queryFn: () => searchDisease(searchValue),
        enabled: isSearching,
    })

    const form = useForm<z.infer<typeof diseaseSchema>>({
        resolver: zodResolver(diseaseSchema),
        defaultValues: { name: "", description: "" },
    })

    const createMutation = useMutation({
        mutationFn: (values: z.infer<typeof diseaseSchema>) =>
            createDisease({ name: values.name, type: values.type, description: values.description }),
        onSuccess: (data) => {
            toast.success("Disease Created", {
                description: `${data?.data?.name || "Disease"} has been added.`,
            })
            form.reset()
            setDialogOpen(false)
            allQuery.refetch()
            if (isSearching) searchQuery.refetch()
        },
        onError: (error: Error) => {
            toast.error("Failed to Create Disease", { description: error.message })
        },
    })

    const activeQuery = isSearching ? searchQuery : allQuery
    const diseases = activeQuery.data?.data || []

    const totalPages = Math.max(1, Math.ceil(diseases.length / PAGE_SIZE))
    const currentPage = Math.min(page, totalPages)
    const pagedDiseases = diseases.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

    // Reset to the first page whenever the result set changes.
    useEffect(() => { setPage(1) }, [searchValue, diseases.length])

    const totalDiseases = allQuery.data?.data?.length

    return (
        <PageContainer>
            <PageHeader
                eyebrow="Clinical setup"
                title={<>Diseases<CountBadge count={totalDiseases} loading={allQuery.isLoading} /></>}
                description="The disease registry used when assigning conditions to patients."
                actions={
                    <AddDialog
                        open={dialogOpen}
                        onOpenChange={setDialogOpen}
                        triggerLabel="Add disease"
                        icon={Microscope}
                        title="Add a new disease"
                        description="Add a new disease to the system registry."
                    >
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}>
                                <AddDialogBody>
                                    <FormField control={form.control} name="name" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Disease name <Req /></FormLabel>
                                            <FormControl><Input placeholder="Hypertension" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="type" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Type <Req /></FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    <SelectItem value="CHRONIC">Chronic</SelectItem>
                                                    <SelectItem value="ACUTE">Acute</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="description" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Description <span className="font-normal text-muted-foreground">(optional)</span></FormLabel>
                                            <FormControl><Textarea placeholder="Brief description..." className="min-h-24 resize-none" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </AddDialogBody>
                                <AddDialogFooter pending={createMutation.isPending} submitLabel="Add disease" />
                            </form>
                        </Form>
                    </AddDialog>
                }
            />

            <CatalogToolbar
                value={searchValue}
                onChange={setSearchValue}
                placeholder="Search diseases by name..."
                resultLabel={isSearching && !activeQuery.isLoading
                    ? `${diseases.length} ${diseases.length === 1 ? "result" : "results"} for “${searchValue}”`
                    : undefined}
            />

            <CatalogResults
                loading={activeQuery.isLoading}
                isEmpty={diseases.length === 0}
                empty={isSearching
                    ? { icon: SearchX, title: "No diseases found", description: `Nothing matches “${searchValue}”. Try a different name.` }
                    : { icon: Microscope, title: "No diseases yet", description: "Add your first disease to the registry." }}
                page={currentPage}
                totalPages={totalPages}
                pageSize={PAGE_SIZE}
                total={diseases.length}
                noun={diseases.length === 1 ? "disease" : "diseases"}
                onPageChange={setPage}
            >
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead>Disease</TableHead>
                            <TableHead className="w-32 text-right">Type</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pagedDiseases.map((disease: any) => (
                            <TableRow key={disease.id}>
                                <TableCell className="whitespace-normal">
                                    <div className="flex items-start gap-3">
                                        <IconTile icon={Microscope} tone="info" className="h-9 w-9 rounded-lg [&_svg]:h-4 [&_svg]:w-4" />
                                        <div className="min-w-0 pt-0.5">
                                            <p className="font-medium text-foreground">{disease.name}</p>
                                            {disease.description ? (
                                                <p className="mt-0.5 line-clamp-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">{disease.description}</p>
                                            ) : (
                                                <p className="mt-0.5 text-xs text-muted-foreground/70">No description</p>
                                            )}
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="text-right align-top">
                                    {disease.type ? (
                                        <StatusPill tone={disease.type === "CHRONIC" ? "warning" : "info"}>
                                            {disease.type === "CHRONIC" ? "Chronic" : disease.type === "ACUTE" ? "Acute" : disease.type}
                                        </StatusPill>
                                    ) : <span className="text-muted-foreground">—</span>}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CatalogResults>
        </PageContainer>
    )
}
