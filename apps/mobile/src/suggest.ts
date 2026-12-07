import { buildSuggestions, emptyLearned, parseLearned, recordOutcome, type Learned, type Suggestion } from '@her-space/domain'
import type { Href } from 'expo-router'
import { addDays, consentGranted, todayKey } from './model'
import { useStore } from './store'

const LEARNED = 'suggestions.learned'

export function suggestionHref(s: Suggestion): Href {
  if (s.kind === 'outfit') return { pathname: '/outfit-plan', params: { day: s.target } }
  if (s.kind === 'stale-task') return { pathname: '/task', params: { id: s.target } }
  return { pathname: '/project', params: { id: s.target, kind: 'goal' } }
}

// Suggestions are off until she turns them on. Everything here runs on the phone.
export function useSuggestions() {
  const { profile, updateProfile, tasks, plans, outfits, outfitPlans, projects } = useStore()
  const enabled = consentGranted(profile, 'suggestions')
  const learned = parseLearned(profile.extras[LEARNED])
  const today = todayKey()
  const suggestion = enabled
    ? buildSuggestions({
        today,
        tomorrow: addDays(today, 1),
        spaces: profile.spaces,
        tasks,
        plans,
        outfits,
        outfitPlans,
        goals: projects.filter((x) => x.kind === 'goal').map((g) => ({ id: g.id, title: g.title, archived: g.archived, steps: g.checklist.length })),
        learned,
      })[0]
    : undefined

  const store = (next: Learned) => updateProfile((c) => ({ ...c, extras: { ...c.extras, [LEARNED]: JSON.stringify(next) } }))

  return {
    enabled,
    learned,
    suggestion,
    record: (s: Suggestion, outcome: 'used' | 'dismissed') => store(recordOutcome(learned, s, outcome)),
    forget: () => store(emptyLearned),
  }
}
