import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function buildGoogleMapsUrl(name: string, address: string): string {
  const query = [name.trim(), address.trim()].filter(Boolean).join(", ")
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

export function buildTelUrl(phone: string): string {
  const cleaned = phone.trim().replace(/[^\d+]/g, "")
  return `tel:${cleaned}`
}

export function buildMailtoUrl(email: string): string {
  return `mailto:${email.trim()}`
}
