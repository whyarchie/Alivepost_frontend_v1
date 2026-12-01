"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Loader2, Plus, CreditCard, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createHospitalOrder,
  verifyHospitalPayment,
  type VerifyHospitalPaymentResponse,
} from "@/lib/api"
import { loadRazorpayScript } from "@/lib/razorpay"
import { cn } from "@/lib/utils"

const PRESET_AMOUNTS = [500, 1000, 2500, 5000]

// Kept in sync with GST_RATE in MarkIAlivepost/src/features/hospital/hospital.service.ts.
// Only used here for a live preview; the backend computes the authoritative amount.
const GST_RATE = 0.18

// Signals the user closed the Razorpay modal without paying — handled quietly
// (no error toast) since it isn't a failure.
const CANCELLED = "PAYMENT_CANCELLED"

export function AddBalanceCard() {
  const [amount, setAmount] = useState("")
  const queryClient = useQueryClient()

  const payMutation = useMutation<VerifyHospitalPaymentResponse["data"], Error, number>({
    mutationFn: async (rupees) => {
      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
      if (!keyId) {
        throw new Error("Razorpay is not configured (missing NEXT_PUBLIC_RAZORPAY_KEY_ID)")
      }

      // Load the checkout script and create the order in parallel.
      const [, orderRes] = await Promise.all([
        loadRazorpayScript(),
        createHospitalOrder(rupees),
      ])

      // The backend returns the order plus prefill details pulled straight from
      // the hospital record in the DB.
      const { order, prefill } = orderRes.data
      const Razorpay = window.Razorpay
      if (!Razorpay) {
        throw new Error("Razorpay checkout is unavailable")
      }

      // Only hide the contact/email fields when we actually have valid values
      // from the DB; otherwise leave them visible so Checkout can collect them.
      const hasContact = !!prefill.contact
      const hasEmail = !!prefill.email

      // Open checkout and resolve once the payment is verified server-side.
      return new Promise<VerifyHospitalPaymentResponse["data"]>((resolve, reject) => {
        const rzp = new Razorpay({
          key: keyId,
          amount: order.amount,
          currency: order.currency,
          name: "Alivepost",
          description: "Hospital wallet top-up",
          order_id: order.id,
          prefill: {
            name: prefill.name || "Hospital",
            email: prefill.email || undefined,
            contact: prefill.contact || undefined,
          },
          // Contact/email come from the DB, so lock and hide them — the payer
          // never sees the "enter contact details" form.
          readonly: { name: true, email: hasEmail, contact: hasContact },
          hidden: { email: hasEmail, contact: hasContact },
          notes: { receipt: order.receipt },
          theme: { color: "#0A1630" },
          modal: {
            ondismiss: () => reject(new Error(CANCELLED)),
          },
          handler: async (response) => {
            try {
              const verifyRes = await verifyHospitalPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              })
              resolve(verifyRes.data)
            } catch (err) {
              reject(err instanceof Error ? err : new Error("Payment verification failed"))
            }
          },
        })

        rzp.on("payment.failed", (resp) => {
          reject(new Error(resp?.error?.description || "The payment could not be completed"))
        })

        rzp.open()
      })
    },
    onSuccess: (data) => {
      setAmount("")
      // Refresh the wallet overview on the billing page.
      queryClient.invalidateQueries({ queryKey: ["hospital-me"] })
      if (data.alreadyProcessed) {
        toast.info("Payment already processed", {
          description: "This payment was previously credited to your wallet.",
        })
        return
      }
      const balanceLine =
        typeof data.balance === "number"
          ? `New balance: ₹${(data.balance / 100).toLocaleString("en-IN", {
              minimumFractionDigits: 2,
            })}`
          : "Your wallet has been credited."
      toast.success("Balance added successfully", { description: balanceLine })
    },
    onError: (error) => {
      if (error.message === CANCELLED) {
        toast("Payment cancelled")
        return
      }
      toast.error("Payment failed", {
        description: error.message || "Something went wrong. Please try again.",
      })
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const rupees = Number(amount)
    if (!Number.isFinite(rupees) || rupees <= 0) {
      toast.error("Enter a valid amount greater than ₹0")
      return
    }
    payMutation.mutate(rupees)
  }

  const isPending = payMutation.isPending

  // Live preview only — mirrors the backend's paise-rounded GST math so the
  // number shown here matches what Razorpay will actually charge.
  const enteredRupees = Number(amount)
  const hasValidAmount = Number.isFinite(enteredRupees) && enteredRupees > 0
  const baseAmountPaise = hasValidAmount ? Math.round(enteredRupees * 100) : 0
  const gstAmountPaise = hasValidAmount ? Math.round(baseAmountPaise * GST_RATE) : 0
  const totalAmountPaise = baseAmountPaise + gstAmountPaise

  const formatPaise = (paise: number) =>
    `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`

  return (
    <section className="w-full overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(10,22,48,0.04)]">
      <header className="flex items-start gap-3 px-6 pt-6">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/15">
          <Plus className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-tight text-foreground">Add balance</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Top up your hospital wallet securely via Razorpay.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="space-y-5 px-6 pb-6 pt-5">
          <div className="space-y-2">
            <Label htmlFor="amount" className="text-[13px]">Amount (INR)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-xl font-medium text-muted-foreground">
                ₹
              </span>
              <Input
                id="amount"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                placeholder="0"
                className="font-display h-14 placeholder:text-muted-foreground/40 rounded-xl pl-10 text-2xl font-semibold tracking-[-0.02em] tabular-nums md:text-2xl [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isPending}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {PRESET_AMOUNTS.map((preset) => {
              const selected = amount === String(preset)
              return (
                <button
                  key={preset}
                  type="button"
                  disabled={isPending}
                  aria-pressed={selected}
                  onClick={() => setAmount(String(preset))}
                  className={cn(
                    "h-9 rounded-lg border text-[13px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40 disabled:pointer-events-none disabled:opacity-50",
                    selected
                      ? "border-brand-navy bg-brand-navy text-white"
                      : "border-border bg-white text-foreground hover:border-slate-300 hover:bg-brand-mist"
                  )}
                >
                  ₹{preset.toLocaleString("en-IN")}
                </button>
              )
            })}
          </div>

          <div className="rounded-xl border border-border bg-brand-mist/60 p-4 text-[13px]">
            <div className="flex justify-between text-muted-foreground">
              <span>Wallet credit</span>
              <span className="tabular-nums">{hasValidAmount ? formatPaise(baseAmountPaise) : "—"}</span>
            </div>
            <div className="mt-1.5 flex justify-between text-muted-foreground">
              <span>GST (18%)</span>
              <span className="tabular-nums">{hasValidAmount ? formatPaise(gstAmountPaise) : "—"}</span>
            </div>
            <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
              <span className="font-medium text-foreground">Total payable</span>
              <span className="font-display text-lg font-semibold tabular-nums text-foreground">
                {hasValidAmount ? formatPaise(totalAmountPaise) : "—"}
              </span>
            </div>
            {hasValidAmount && (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Your wallet will be credited {formatPaise(baseAmountPaise)} — GST is a tax, not
                spendable balance.
              </p>
            )}
          </div>

          <Button type="submit" className="h-11 w-full rounded-xl text-[15px]" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CreditCard className="mr-2 h-4 w-4" />
                Pay with Razorpay
              </>
            )}
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-green-ink" />
            Payments are processed securely by Razorpay.
          </p>
        </div>
      </form>
    </section>
  )
}
