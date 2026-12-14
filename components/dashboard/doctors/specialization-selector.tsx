"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Check,
  ChevronsUpDown,
  Loader2,
  Plus,
  Search,
  X,
} from "lucide-react"
import { toast } from "sonner"

import {
  createSpecialization,
  getAllSpecializations,
  searchSpecializations,
  type Specialization,
} from "@/lib/api"
import { useDebounce } from "@/hooks/use-debounce"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function SpecializationSelector({
  value,
  onChange,
  disabled = false,
  invalid = false,
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
}) {
  const queryClient = useQueryClient()
  const containerRef = useRef<HTMLDivElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState("")
  const [newDescription, setNewDescription] = useState("")
  const [selectedCache, setSelectedCache] = useState<Specialization | null>(
    null,
  )

  const trimmedSearch = search.trim()
  const debouncedSearch = useDebounce(trimmedSearch, 300)
  const isSearching = debouncedSearch.length > 0

  const allQuery = useQuery({
    queryKey: ["specializations-all"],
    queryFn: getAllSpecializations,
    enabled: open || Boolean(value),
  })

  const searchQuery = useQuery({
    queryKey: ["specializations-search", debouncedSearch],
    queryFn: () => searchSpecializations(debouncedSearch),
    enabled: open && isSearching,
  })

  const createMutation = useMutation({
    mutationFn: () =>
      createSpecialization({
        name: newName.trim(),
        ...(newDescription.trim()
          ? { description: newDescription.trim() }
          : {}),
      }),
    onSuccess: (res) => {
      toast.success("Specialization Created", {
        description: `${res.data.name} has been added and selected.`,
      })
      setSelectedCache(res.data)
      onChange(String(res.data.id))
      queryClient.invalidateQueries({ queryKey: ["specializations-all"] })
      queryClient.invalidateQueries({ queryKey: ["specializations-search"] })
      setCreating(false)
      setNewName("")
      setNewDescription("")
      setSearch("")
      setOpen(false)
    },
    onError: (error: Error) => {
      toast.error("Failed to Create Specialization", {
        description: error.message,
      })
    },
  })

  // Close dropdown when clicking outside.
  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    return () => document.removeEventListener("mousedown", handlePointerDown)
  }, [open])

  // Focus search input and keep dropdown visible inside scrollable dialogs.
  useEffect(() => {
    if (!open) {
      setCreating(false)
      return
    }
    requestAnimationFrame(() => {
      if (!creating) searchInputRef.current?.focus()
      dropdownRef.current?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      })
    })
  }, [open, creating])

  const allItems = allQuery.data?.data ?? []
  const searchItems = searchQuery.data?.data ?? []
  const items = isSearching ? searchItems : allItems

  const selectedItem = useMemo(() => {
    if (!value) return null
    if (selectedCache && String(selectedCache.id) === value) {
      return selectedCache
    }
    return (
      allItems.find((s) => String(s.id) === value) ??
      searchItems.find((s) => String(s.id) === value) ??
      null
    )
  }, [value, selectedCache, allItems, searchItems])

  const exactSearchMatch = useMemo(() => {
    if (!trimmedSearch) return null
    const lower = trimmedSearch.toLowerCase()
    return (
      allItems.find((item) => item.name.toLowerCase() === lower) ??
      items.find((item) => item.name.toLowerCase() === lower) ??
      null
    )
  }, [allItems, items, trimmedSearch])

  const trimmedNewName = newName.trim()
  const exactCreateMatch = useMemo(() => {
    if (!trimmedNewName) return null
    const lower = trimmedNewName.toLowerCase()
    return allItems.find((item) => item.name.toLowerCase() === lower) ?? null
  }, [allItems, trimmedNewName])

  const matchingAvailableForCreate = useMemo(() => {
    if (!trimmedNewName) return allItems
    const lower = trimmedNewName.toLowerCase()
    return allItems.filter((item) => item.name.toLowerCase().includes(lower))
  }, [allItems, trimmedNewName])

  const isLoadingList = isSearching
    ? trimmedSearch !== debouncedSearch || searchQuery.isLoading
    : allQuery.isLoading

  function handleSelect(spec: Specialization) {
    setSelectedCache(spec)
    onChange(String(spec.id))
    setOpen(false)
    setSearch("")
    setCreating(false)
  }

  function startCreate(prefillName?: string) {
    setNewName(prefillName ?? trimmedSearch)
    setNewDescription("")
    setCreating(true)
  }

  function handleCreateSubmit() {
    if (exactCreateMatch) {
      toast.info("Already available", {
        description: `“${exactCreateMatch.name}” already exists.`,
      })
      return
    }
    const cleanName = trimmedNewName
    if (cleanName.length < 2 || cleanName.length > 100) {
      toast.error("Invalid specialization name", {
        description: "Name must be between 2 and 100 characters.",
      })
      return
    }
    if (newDescription.trim().length > 500) {
      toast.error("Description too long", {
        description: "Description cannot exceed 500 characters.",
      })
      return
    }
    createMutation.mutate()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-invalid={invalid}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none",
          "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "disabled:cursor-not-allowed disabled:opacity-50",
          invalid ? "border-destructive ring-destructive/20" : "border-input",
          !selectedItem && "text-muted-foreground",
        )}
      >
        <span className="truncate">
          {selectedItem ? selectedItem.name : "Select specialization"}
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
      </button>

      {open && (
        <div
          ref={dropdownRef}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation()
              if (creating) setCreating(false)
              else setOpen(false)
            }
          }}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-[0_14px_34px_-12px_rgba(10,22,48,0.28)]"
        >
          {creating ? (
            <div className="space-y-3 p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  New specialization
                </p>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="rounded-md p-1 text-muted-foreground hover:bg-brand-mist hover:text-foreground"
                  aria-label="Back to specialization list"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <Input
                autoFocus
                placeholder="Specialization name (e.g. Cardiology)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleCreateSubmit()
                  }
                }}
                disabled={createMutation.isPending}
              />
              {exactCreateMatch && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-800">
                  <span className="truncate">
                    <strong>{exactCreateMatch.name}</strong> is already available.
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelect(exactCreateMatch)}
                    className="shrink-0 font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-950"
                  >
                    Select
                  </button>
                </div>
              )}
              <Input
                placeholder="Description (optional)"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleCreateSubmit()
                  }
                }}
                disabled={createMutation.isPending || !!exactCreateMatch}
              />
              <div className="space-y-1.5 rounded-lg border border-border bg-brand-mist/40 p-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Available ({matchingAvailableForCreate.length})
                </p>
                {matchingAvailableForCreate.length === 0 ? (
                  <p className="py-1 text-xs text-muted-foreground">
                    No matching specialization — ready to create.
                  </p>
                ) : (
                  <ul className="max-h-28 space-y-0.5 overflow-y-auto">
                    {matchingAvailableForCreate.map((spec) => (
                      <li key={spec.id}>
                        <button
                          type="button"
                          onClick={() => handleSelect(spec)}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs text-foreground hover:bg-white"
                        >
                          <span className="truncate">{spec.name}</span>
                          {exactCreateMatch?.id === spec.id && (
                            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                              Already available
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setCreating(false)}
                  disabled={createMutation.isPending}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    trimmedNewName.length < 2 ||
                    !!exactCreateMatch ||
                    createMutation.isPending
                  }
                  onClick={handleCreateSubmit}
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create & select"
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      if (items.length === 1) {
                        handleSelect(items[0])
                      }
                    }
                  }}
                  placeholder="Search specializations..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="rounded p-0.5 text-muted-foreground hover:bg-brand-mist hover:text-foreground"
                    aria-label="Clear specialization search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-52 overflow-y-auto p-1">
                {isLoadingList ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Searching...
                  </div>
                ) : items.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                    {isSearching
                      ? `No specializations matching “${debouncedSearch}”.`
                      : "No specializations found."}
                  </div>
                ) : (
                  <ul>
                    {items.map((spec) => {
                      const isSelected = String(spec.id) === value
                      return (
                        <li key={spec.id}>
                          <button
                            type="button"
                            onClick={() => handleSelect(spec)}
                            className={cn(
                              "flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-brand-mist",
                              isSelected && "bg-brand-mist/80 font-medium",
                            )}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-foreground">
                                {spec.name}
                              </p>
                              {spec.description && (
                                <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                                  {spec.description}
                                </p>
                              )}
                            </div>
                            {isSelected && (
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              <div className="border-t border-border bg-brand-mist/50 p-1.5">
                {exactSearchMatch ? (
                  <p className="px-2.5 py-1.5 text-xs font-medium text-amber-700">
                    “{exactSearchMatch.name}” is already available — select it above.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => startCreate(trimmedSearch)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-brand-blue transition-colors hover:bg-brand-blue/10"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {trimmedSearch
                        ? `Create “${trimmedSearch}”`
                        : "Create new specialization"}
                    </span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
