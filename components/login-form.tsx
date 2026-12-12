"use client"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Image from "next/image"
import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { hospitalLogin } from "@/lib/api"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import Link from "next/link"
import { Loader2, ShieldCheck, Eye, EyeOff } from "lucide-react"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [userId, setUserId] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get("redirect") || "/dashboard"

  const loginMutation = useMutation({
    mutationFn: () => hospitalLogin(userId, password),
    onSuccess: (data) => {
      // The backend sets the token cookie via Set-Cookie header automatically.
      // If the token is also in the response body, set it manually as a fallback.
      const token = data?.data?.token || data?.token
      if (token && token !== "undefined") {
        document.cookie = `token=${token}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`
      }

      // Store hospital info for the sidebar and for prefilling checkout
      // (contact number / email are used by the Razorpay top-up flow).
      const hospitalInfo = {
        id: data?.data?.id ?? null,
        name: data?.data?.name || "Hospital",
        userId: data?.data?.userId || userId,
        contactNumber: data?.data?.contactNumber || "",
        email: data?.data?.email || "",
        // Rupees charged to the wallet per enrolled patient per day.
        perDayPatientCost: data?.data?.perDayPatientCost ?? null,
      }
      localStorage.setItem("hospitalInfo", JSON.stringify(hospitalInfo))

      toast.success("Login Successful", {
        description: `Welcome back, ${hospitalInfo.name}!`,
      })
      window.location.href = redirectTo
    },
    onError: (error: Error) => {
      toast.error("Login Failed", {
        description: error.message || "Invalid credentials. Please try again.",
      })
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!userId.trim() || !password.trim()) {
      toast.error("Please fill in all fields")
      return
    }
    loginMutation.mutate()
  }

  return (
    <div
      className={cn(
        "relative flex min-h-screen w-full flex-col bg-[#F7F9FC] text-[#0A1630]",
        className
      )}
      {...props}
    >
      {/* Decorative Redwood-style band */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-[72px] h-[300px] overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, #07122A 0%, #0B2E6B 60%, #12506B 100%)",
        }}
      >
        <svg
          className="absolute inset-0 h-full w-full opacity-[0.12]"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern id="rw" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M0 24 Q12 12 24 24 T48 24" fill="none" stroke="#fff" strokeWidth="1.2" />
              <path d="M0 40 Q12 28 24 40 T48 40" fill="none" stroke="#fff" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#rw)" />
        </svg>
      </div>

      {/* Header */}
      <header className="relative z-10 flex h-[72px] items-center border-b border-[#E4E8EF] bg-white px-6 md:px-10">
        <Image
          src="/logo.png"
          alt="AlivePost"
          width={900}
          height={472}
          priority
          className="h-14 w-auto"
        />
        <span className="ml-4 hidden border-l border-[#D6D2CD] pl-4 text-sm font-medium text-[#6F6A66] sm:inline">
          Hospital Portal
        </span>
      </header>

      {/* Main */}
      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pb-12 pt-10 md:pt-16">
        <div className="w-full max-w-[420px] rounded-md bg-white shadow-[0_4px_24px_rgba(22,21,19,0.12)]">
          <div className="h-1 w-full rounded-t-md bg-gradient-to-r from-[#0496FD] to-[#7CC242]" />
          <form onSubmit={handleSubmit} className="space-y-6 px-8 pb-8 pt-7" noValidate>
            <div className="space-y-1">
              <h1 className="text-[26px] font-semibold leading-tight tracking-tight">
                Sign In
              </h1>
              <p className="text-sm text-[#6F6A66]">
                Use your AlivePost hospital account
              </p>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="userId" className="text-[13px] font-medium text-[#3B3734]">
                  User ID
                </Label>
                <Input
                  id="userId"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  className="h-11 rounded-[4px] border-[#9E9892] bg-white px-3 text-[15px] shadow-none focus-visible:border-[#0496FD] focus-visible:ring-1 focus-visible:ring-[#0496FD]"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  required
                  disabled={loginMutation.isPending}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-[13px] font-medium text-[#3B3734]">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="h-11 rounded-[4px] border-[#9E9892] bg-white pl-3 pr-11 text-[15px] shadow-none focus-visible:border-[#0496FD] focus-visible:ring-1 focus-visible:ring-[#0496FD]"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={loginMutation.isPending}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#6F6A66] hover:text-[#0A1630]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              className="h-11 w-full rounded-[4px] bg-[#0A1630] text-[15px] font-semibold text-white hover:bg-[#0B2E6B]"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                "Sign In"
              )}
            </Button>

            <div className="flex items-start gap-2 rounded-[4px] bg-[#F7F9FC] px-3 py-2.5 text-xs text-[#6F6A66]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                Forgot your credentials? Contact your hospital administrator or AlivePost support.
              </span>
            </div>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#E4E8EF] bg-[#F7F9FC] px-6 py-5 text-xs text-[#6F6A66] md:px-10">
        <div className="flex flex-col items-center justify-between gap-3 md:flex-row">
          <span>© {new Date().getFullYear()} Quillsstroke Private Limited (AlivePost). All rights reserved.</span>
          <nav className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-[#0A1630] hover:underline underline-offset-4">
              Privacy Policy
            </Link>
            <span className="text-[#C9C5C0]">|</span>
            <span>By signing in, you agree to our terms of use</span>
          </nav>
        </div>
      </footer>
    </div>
  )
}
