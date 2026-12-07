import type { Person, Project } from '@/model'

// EVENT-10 shared helpers for the vendor screens. Everything shown comes from what she typed.
export const VENDOR = 'vendor'
export const vendorServices = ['Venue', 'Catering', 'Photography', 'Music', 'Flowers', 'Cake', 'Decor', 'Transport', 'Other'] as const
export const vendorStates = ['Considering', 'Contacted', 'Booked', 'Not using'] as const
export type VendorState = (typeof vendorStates)[number]

export const stateOf = (v: Person): VendorState | '' => vendorStates.find((s) => s === v.fields.state) ?? ''

// Occasions she can attach a vendor to: not archived.
export const openOccasions = (projects: Project[]) => projects.filter((p) => p.kind === 'occasion' && !p.archived)

export const isEmail = (t: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.trim())

// Digits, spaces and the usual separators, with at least 5 digits.
export function isPhone(t: string): boolean {
  const s = t.trim()
  return /^\+?[\d\s().-]+$/.test(s) && s.replace(/\D/g, '').length >= 5
}

export const dialUrl = (t: string) => `tel:${t.trim().replace(/[^\d+]/g, '')}`
