import type { Item } from '@/model'

// SOCIAL-05 shared helpers for the date night planner. Everything comes from what she typed.
export const DATE_NIGHT = 'datenight'
export const dateStatuses = ['idea', 'planned', 'done'] as const
export type DateStatus = (typeof dateStatuses)[number]
export const dateStatusLabels: Record<DateStatus, string> = { idea: 'Idea', planned: 'Planned', done: 'Done' }

export const statusOf = (i: Item): DateStatus => dateStatuses.find((s) => s === i.status) ?? 'idea'

export const isTimeText = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)

export type CheckEntry = { text: string; done: boolean }

export function parseChecklist(raw: string | undefined): CheckEntry[] {
  if (!raw) return []
  try {
    const v: unknown = JSON.parse(raw)
    if (!Array.isArray(v)) return []
    const out: CheckEntry[] = []
    for (const e of v) {
      if (e && typeof e === 'object' && typeof (e as CheckEntry).text === 'string') {
        out.push({ text: (e as CheckEntry).text, done: (e as CheckEntry).done === true })
      }
    }
    return out
  } catch {
    return []
  }
}

export const stringifyChecklist = (list: CheckEntry[]) => JSON.stringify(list)
