import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  MessagesSquare,
  Microscope,
  Pill,
  Stethoscope,
  UserRoundPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { title: string; url: string; icon: LucideIcon; description: string }

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, description: "Your hospital at a glance" },
    ],
  },
  {
    label: "Patient care",
    items: [
      { title: "Bookings", url: "/dashboard/bookings", icon: CalendarCheck, description: "Public appointment requests" },
      { title: "Patients", url: "/dashboard/patients", icon: Users, description: "Search and manage enrolled patients" },
      { title: "High risk", url: "/dashboard/high-risk", icon: AlertTriangle, description: "Patients who need attention" },
      { title: "Recovered", url: "/dashboard/recovered", icon: CheckCircle2, description: "Patients who completed recovery" },
      { title: "Messages", url: "/dashboard/messages", icon: MessagesSquare, description: "Conversations with patients" },
      { title: "Enroll patient", url: "/dashboard/create-patient", icon: UserRoundPlus, description: "Register a new patient" },
    ],
  },
  {
    label: "Clinical setup",
    items: [
      { title: "Doctors", url: "/dashboard/doctors", icon: Stethoscope, description: "Your hospital's doctors" },
      { title: "Medications", url: "/dashboard/medications", icon: Pill, description: "Medicine catalogue" },
      { title: "Diseases", url: "/dashboard/diseases", icon: Microscope, description: "Disease registry" },
      { title: "Progress builder", url: "/dashboard/create-progress", icon: ClipboardList, description: "Build follow-up questionnaires" },
    ],
  },
  {
    label: "Account",
    items: [
      { title: "Hospital profile", url: "/dashboard/profile", icon: Building2, description: "Logo, facilities, and gallery photos" },
      { title: "Billing", url: "/dashboard/billing", icon: Wallet, description: "Wallet balance and top-ups" },
    ],
  },
]

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

export function isNavActive(pathname: string, url: string) {
  return url === "/dashboard" ? pathname === url : pathname === url || pathname.startsWith(url + "/")
}

export function navItemFor(pathname: string): NavItem | undefined {
  // Longest matching URL wins, so nested routes resolve to their section.
  return [...ALL_NAV_ITEMS].sort((a, b) => b.url.length - a.url.length).find((i) => isNavActive(pathname, i.url))
}

export const HELP_URL =
  "https://docs.google.com/document/d/e/2PACX-1vThgELo4Z5QM6SWYp9eIL3ApjvnDGR6XQegSt_J4tnmvBcIYqo8Z94hmcgnQ0FmHQ/pub"
