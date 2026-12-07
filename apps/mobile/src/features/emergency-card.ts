// SAFE-05 helpers: parse and build the emergency card stored in profile.extras['emergency'].
export const emergencyKey = 'emergency'

export const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Not sure'] as const

export type EmergencyCard = {
  name: string
  bloodType: string
  conditions: string
  medicines: string
  allergies: string
  contact1Name: string
  contact1Phone: string
  contact2Name: string
  contact2Phone: string
  notes: string
  updatedOn: string
}

export const blankCard: EmergencyCard = {
  name: '',
  bloodType: '',
  conditions: '',
  medicines: '',
  allergies: '',
  contact1Name: '',
  contact1Phone: '',
  contact2Name: '',
  contact2Phone: '',
  notes: '',
  updatedOn: '',
}

export function parseCard(raw: string | undefined): EmergencyCard {
  if (!raw) return { ...blankCard }
  try {
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ...blankCard }
    const record = data as Record<string, unknown>
    const next = { ...blankCard }
    for (const key of Object.keys(blankCard) as (keyof EmergencyCard)[]) {
      const value = record[key]
      if (typeof value === 'string') next[key] = value
    }
    return next
  } catch {
    return { ...blankCard }
  }
}

export function cardHasContent(card: EmergencyCard) {
  return (Object.keys(blankCard) as (keyof EmergencyCard)[]).some((key) => key !== 'updatedOn' && card[key].trim() !== '')
}

// Keeps digits and a leading plus so the dialler gets a clean number.
export function dialNumber(phone: string) {
  const trimmed = phone.trim()
  const digits = trimmed.replace(/[^\d]/g, '')
  return digits ? `${trimmed.startsWith('+') ? '+' : ''}${digits}` : ''
}
