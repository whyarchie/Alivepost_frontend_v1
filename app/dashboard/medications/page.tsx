"use client"

import { useEffect, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Pill, SearchX } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
    Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form"
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { toast } from "sonner"
import { searchMedicine, createMedicine, getAllMedicines } from "@/lib/api"
import { IconTile, PageContainer, PageHeader, StatusPill } from "@/components/dashboard/kit"
import {
    AddDialog, AddDialogBody, AddDialogFooter, CatalogResults, CatalogToolbar, CountBadge, Req,
} from "@/components/dashboard/catalog/catalog-page"

const PAGE_SIZE = 5

const DOSAGE_FORMS = [
    "TABLET", "CAPSULE", "SYRUP", "INJECTION", "OINTMENT",
    "DROPS", "CREAM", "GEL", "INHALER", "POWDER",
]

const medicineSchema = z.object({
    brandName: z.string().min(1, "Brand name is required"),
    genericName: z.string().min(1, "Generic name is required"),
    dosageForm: z.string().min(1, "Select a dosage form"),
    dosageStrength: z.string().optional(),
    manufacturer: z.string().min(1, "Manufacturer is required"),
})

export default function MedicationsPage() {
    const [searchValue, setSearchValue] = useState("")
    const [dialogOpen, setDialogOpen] = useState(false)
    const [page, setPage] = useState(1)

    const isSearching = searchValue.length > 0

    const allQuery = useQuery({
        queryKey: ["medicine-all"],
        queryFn: () => getAllMedicines(),
    })

    const searchQuery = useQuery({
        queryKey: ["medicine-search", searchValue],
        queryFn: () => searchMedicine(searchValue),
        enabled: isSearching,
    })

    const form = useForm<z.infer<typeof medicineSchema>>({
        resolver: zodResolver(medicineSchema),
        defaultValues: { brandName: "", genericName: "", dosageStrength: "", manufacturer: "" },
    })

    const createMutation = useMutation({
        mutationFn: (values: z.infer<typeof medicineSchema>) => createMedicine(values),
        onSuccess: (data) => {
            toast.success("Medicine Created", {
                description: `${data?.data?.brandName || "Medicine"} has been added.`,
            })
            form.reset()
            setDialogOpen(false)
            allQuery.refetch()
            if (isSearching) searchQuery.refetch()
        },
        onError: (error: Error) => {
            toast.error("Failed to Create Medicine", { description: error.message })
        },
    })

    const activeQuery = isSearching ? searchQuery : allQuery
    const medicines = activeQuery.data?.data || []

    const totalPages = Math.max(1, Math.ceil(medicines.length / PAGE_SIZE))
    const currentPage = Math.min(page, totalPages)
    const pagedMedicines = medicines.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

    // Reset to the first page whenever the result set changes.
    useEffect(() => { setPage(1) }, [searchValue, medicines.length])

    const totalMedicines = allQuery.data?.data?.length

    return (
        <PageContainer>
            <PageHeader
                eyebrow="Clinical setup"
                title={<>Medications<CountBadge count={totalMedicines} loading={allQuery.isLoading} /></>}
                description="Search and manage medicines in your hospital's formulary."
                actions={
                    <AddDialog
                        open={dialogOpen}
                        onOpenChange={setDialogOpen}
                        triggerLabel="Add medicine"
                        icon={Pill}
                        title="Add a new medicine"
                        description="Enter the medicine details to add it to the formulary."
                        className="sm:max-w-lg"
                    >
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit((v) => createMutation.mutate(v))}>
                                <AddDialogBody>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField control={form.control} name="brandName" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Brand name <Req /></FormLabel>
                                                <FormControl><Input placeholder="Paracetamol" {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                        <FormField control={form.control} name="genericName" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Generic name <Req /></FormLabel>
                                                <FormControl><Input placeholder="Acetaminophen" {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    </div>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <FormField control={form.control} name="dosageForm" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Dosage form <Req /></FormLabel>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Select form" /></SelectTrigger></FormControl>
                                                    <SelectContent>
                                                        {DOSAGE_FORMS.map(f => (
                                                            <SelectItem key={f} value={f}>{titleCase(f)}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                        <FormField control={form.control} name="dosageStrength" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Strength <span className="font-normal text-muted-foreground">(optional)</span></FormLabel>
                                                <FormControl><Input placeholder="500mg" {...field} /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    </div>
                                    <FormField control={form.control} name="manufacturer" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Manufacturer <Req /></FormLabel>
                                            <FormControl><Input placeholder="PharmaCorp" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </AddDialogBody>
                                <AddDialogFooter pending={createMutation.isPending} submitLabel="Add medicine" />
                            </form>
                        </Form>
                    </AddDialog>
                }
            />

            <CatalogToolbar
                value={searchValue}
                onChange={setSearchValue}
                placeholder="Search medicines by name..."
                resultLabel={isSearching && !activeQuery.isLoading
                    ? `${medicines.length} ${medicines.length === 1 ? "result" : "results"} for “${searchValue}”`
                    : undefined}
            />

            <CatalogResults
                loading={activeQuery.isLoading}
                isEmpty={medicines.length === 0}
                empty={isSearching
                    ? { icon: SearchX, title: "No medicines found", description: `Nothing matches “${searchValue}”. Try a brand or generic name.` }
                    : { icon: Pill, title: "No medicines yet", description: "Add your first medicine to build the formulary." }}
                page={currentPage}
                totalPages={totalPages}
                pageSize={PAGE_SIZE}
                total={medicines.length}
                noun={medicines.length === 1 ? "medicine" : "medicines"}
                onPageChange={setPage}
            >
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead>Medicine</TableHead>
                            <TableHead>Form</TableHead>
                            <TableHead>Strength</TableHead>
                            <TableHead>Manufacturer</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pagedMedicines.map((med: any) => (
                            <TableRow key={med.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <IconTile icon={Pill} tone="info" className="h-9 w-9 rounded-lg [&_svg]:h-4 [&_svg]:w-4" />
                                        <div className="min-w-0">
                                            <p className="font-medium text-foreground">{med.brandName}</p>
                                            <p className="text-xs text-muted-foreground">{med.genericName}</p>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    {med.dosageForm ? (
                                        <StatusPill tone="neutral" dot={false}>{titleCase(med.dosageForm)}</StatusPill>
                                    ) : <span className="text-muted-foreground">—</span>}
                                </TableCell>
                                <TableCell className="tabular-nums">
                                    {med.dosageStrength || <span className="text-muted-foreground">—</span>}
                                </TableCell>
                                <TableCell className="text-muted-foreground">{med.manufacturer}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CatalogResults>
        </PageContainer>
    )
}

function titleCase(s: string) {
    return s.charAt(0) + s.slice(1).toLowerCase()
}
