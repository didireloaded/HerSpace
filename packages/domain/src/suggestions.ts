// Suggestions worked out on the phone from simple rules over the user's own records.
// No model, no network. Journal, mood, cycle and other health records are not inputs.

export const suggestionKinds = ['outfit', 'stale-task', 'goal-step'] as const
export type SuggestionKind = (typeof suggestionKinds)[number]

export type Suggestion = {
  // Stable for one situation, so "Not now" hides this one and not the next of its kind.
  key: string
  kind: SuggestionKind
  title: string
  // Always the fact from her own records that produced the suggestion.
  reason: string
  action: string
  // The record the action opens: a day for an outfit, an id for a task or goal.
  target: string
}

export type Learned = {
  counts: Partial<Record<SuggestionKind, { used: number; dismissed: number }>>
  // Keys she said "Not now" to. Capped so it cannot grow without limit.
  hidden: string[]
}

export type SuggestInput = {
  today: string
  tomorrow: string
  spaces: { wardrobe: boolean; goals: boolean }
  tasks: { id: string; title: string; done: boolean; due: string; repeat: string; archived: boolean }[]
  plans: { title: string; date: string; time: string; kind: string }[]
  outfits: { archived: boolean }[]
  outfitPlans: { date: string }[]
  goals: { id: string; title: string; archived: boolean; steps: number }[]
  learned: Learned
}

export const emptyLearned: Learned = { counts: {}, hidden: [] }

// A one-off task this many days past its due date counts as stuck.
export const staleAfterDays = 7
// A kind she has dismissed this often without ever using it stops appearing.
export const muteAfterDismissals = 3
const hiddenLimit = 50

function daysApart(from: string, to: string) {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000)
}

export function kindMuted(learned: Learned, kind: SuggestionKind) {
  const c = learned.counts[kind]
  return !!c && c.used === 0 && c.dismissed >= muteAfterDismissals
}

// Every suggestion that applies today, most time-bound first. The screen shows the first one.
export function buildSuggestions(input: SuggestInput): Suggestion[] {
  const out: Suggestion[] = []

  if (input.spaces.wardrobe && input.outfits.some((o) => !o.archived) && !input.outfitPlans.some((o) => o.date === input.tomorrow)) {
    const plan = input.plans
      .filter((x) => x.date === input.tomorrow && x.kind !== 'routine')
      .sort((a, b) => a.time.localeCompare(b.time))[0]
    if (plan)
      out.push({
        key: `outfit:${input.tomorrow}`,
        kind: 'outfit',
        title: 'Plan tomorrow’s outfit',
        reason: `${plan.title} is tomorrow and no outfit is planned`,
        action: 'Plan outfit',
        target: input.tomorrow,
      })
  }

  const stale = input.tasks
    .filter((t) => !t.archived && !t.done && t.repeat === 'none' && !!t.due && daysApart(t.due, input.today) >= staleAfterDays)
    .sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title))[0]
  if (stale) {
    const days = daysApart(stale.due, input.today)
    out.push({
      key: `stale-task:${stale.id}:${stale.due}`,
      kind: 'stale-task',
      title: `Pick a new day for “${stale.title}”`,
      reason: `It was due ${days} days ago and is your oldest open task`,
      action: 'Open task',
      target: stale.id,
    })
  }

  if (input.spaces.goals) {
    const goal = input.goals.filter((g) => !g.archived && g.steps === 0).sort((a, b) => a.title.localeCompare(b.title))[0]
    if (goal)
      out.push({
        key: `goal-step:${goal.id}`,
        kind: 'goal-step',
        title: `Add a first milestone to “${goal.title}”`,
        reason: 'This goal has no milestones yet',
        action: 'Add a milestone',
        target: goal.id,
      })
  }

  return out.filter((s) => !input.learned.hidden.includes(s.key) && !kindMuted(input.learned, s.kind))
}

export function recordOutcome(learned: Learned, suggestion: Pick<Suggestion, 'key' | 'kind'>, outcome: 'used' | 'dismissed'): Learned {
  const before = learned.counts[suggestion.kind] ?? { used: 0, dismissed: 0 }
  return {
    counts: { ...learned.counts, [suggestion.kind]: { ...before, [outcome]: before[outcome] + 1 } },
    hidden: [...learned.hidden.filter((k) => k !== suggestion.key), suggestion.key].slice(-hiddenLimit),
  }
}

// Reads what was stored. Anything unreadable becomes "nothing learned" instead of failing.
export function parseLearned(text: string | undefined): Learned {
  if (!text) return emptyLearned
  try {
    const raw = JSON.parse(text) as { counts?: unknown; hidden?: unknown }
    const counts: Learned['counts'] = {}
    if (raw.counts && typeof raw.counts === 'object')
      for (const kind of suggestionKinds) {
        const c = (raw.counts as Record<string, { used?: unknown; dismissed?: unknown }>)[kind]
        if (!c) continue
        const used = Number.isInteger(c.used) && (c.used as number) >= 0 ? (c.used as number) : 0
        const dismissed = Number.isInteger(c.dismissed) && (c.dismissed as number) >= 0 ? (c.dismissed as number) : 0
        counts[kind] = { used, dismissed }
      }
    const hidden = Array.isArray(raw.hidden) ? raw.hidden.filter((k): k is string => typeof k === 'string').slice(-hiddenLimit) : []
    return { counts, hidden }
  } catch {
    return emptyLearned
  }
}
