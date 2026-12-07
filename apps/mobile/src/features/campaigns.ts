import { daysBetween, isDateKey, longDate, relativeDay, type Item } from '@/model'

export const campaignCollection = 'campaign'
export const deliverableCollection = 'deliverable'

export const stages = ['pitched', 'agreed', 'active', 'delivered', 'paid', 'closed'] as const
export type Stage = (typeof stages)[number]

export const stageLabels: Record<Stage, string> = {
  pitched: 'Pitched',
  agreed: 'Agreed',
  active: 'In progress',
  delivered: 'Delivered',
  paid: 'Paid',
  closed: 'Closed',
}

export const stageOf = (item: Item): Stage => ((stages as readonly string[]).includes(item.status) ? (item.status as Stage) : 'pitched')

export const deliverablesOf = (items: Item[], campaignId: string) =>
  items.filter((i) => i.collection === deliverableCollection && i.refId === campaignId).sort(byDate)

export function byDate(a: Item, b: Item) {
  const da = isDateKey(a.date) ? a.date : '9999-12-31'
  const db = isDateKey(b.date) ? b.date : '9999-12-31'
  return da.localeCompare(db) || a.name.localeCompare(b.name)
}

// Earliest date among deliverables not yet marked done, or '' when there are none.
export function nextDeliverableDate(list: Item[]) {
  const open = list.filter((d) => !d.done && isDateKey(d.date)).map((d) => d.date).sort()
  return open[0] ?? ''
}

// Compares today with the date she typed. Nothing else is inferred.
export function paymentText(c: Item, today: string) {
  if (c.done) return isDateKey(c.fields.paidOn ?? '') ? `Received ${longDate(c.fields.paidOn)}` : 'Received'
  if (!isDateKey(c.until)) return ''
  if (daysBetween(today, c.until) < 0) return `Overdue since ${longDate(c.until)}`
  return `Due ${relativeDay(c.until, today)}`
}

export const isOverdue = (c: Item, today: string) => !c.done && isDateKey(c.until) && daysBetween(today, c.until) < 0
