import type { Person } from '@/model'

export const PARTY_KIND = 'party'
export const partyRoles = ['Maid of honour', 'Bridesmaid', 'Best man', 'Groomsman', 'Host', 'Helper', 'Other'] as const

export type PartyTask = { id: string; text: string; done: boolean }

export function parseTasks(raw: string | undefined): PartyTask[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.flatMap((entry, index) => {
      if (!entry || typeof entry !== 'object') return []
      const { id, text, done } = entry as Record<string, unknown>
      if (typeof text !== 'string') return []
      return [{ id: typeof id === 'string' && id ? id : `t${index}`, text, done: done === true }]
    })
  } catch {
    return []
  }
}

export const tasksOf = (person: Person) => parseTasks(person.fields.tasks)
export const encodeTasks = (tasks: PartyTask[]) => JSON.stringify(tasks.map(({ id, text, done }) => ({ id, text, done })))

export function progressText(tasks: PartyTask[]) {
  if (!tasks.length) return 'No tasks yet'
  const done = tasks.filter((t) => t.done).length
  return `${done} of ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} done`
}

export const newTaskId = (n: number) => `${Date.now().toString(36)}${n.toString(36)}`
