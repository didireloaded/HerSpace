// TRAVEL-10 helpers: the kinds of contact and a dial link built only from what was typed.
export const tripContactKind = 'trip-contact'

export const contactRelations = ['Accommodation', 'Host', 'Embassy or consulate', 'Insurer', 'Local friend', 'Transport', 'Other'] as const
export type ContactRelation = (typeof contactRelations)[number]

// Keeps a leading + and the digits, so the dialler gets a clean number. The saved text stays as she typed it.
export function dialUrl(phone: string): string {
  const trimmed = phone.trim()
  const digits = trimmed.replace(/\D/g, '')
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${digits}`
}

export function hasDigits(phone: string): boolean {
  return /\d/.test(phone)
}
