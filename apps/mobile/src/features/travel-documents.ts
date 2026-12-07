export const travelDocTypes = ['Passport', 'Visa', 'Insurance', 'Ticket', 'Vaccination card', 'Other'] as const
export type TravelDocType = (typeof travelDocTypes)[number]
export const isTravelDocType = (v: string): v is TravelDocType => (travelDocTypes as readonly string[]).includes(v)

// Keeps digits, plus, spaces, brackets, dashes and a leading plus for a dialler number.
export const dialTarget = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`
export const isDialable = (phone: string) => phone.replace(/\D/g, '').length >= 3
