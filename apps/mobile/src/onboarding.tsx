import { createContext, useContext, useState, type ReactNode } from 'react'
import { defaultProfile, widgetIds, type Interest, type Profile, type WidgetId } from './model'

// Onboarding collects answers in memory and saves them once, on the last step, so a half
// finished setup never leaves a partial profile behind.
type Draft = Pick<Profile, 'name' | 'adult' | 'spaces' | 'interests' | 'widgets' | 'consents'>
type Ctx = { draft: Draft; update: (patch: Partial<Draft>) => void }

const OnboardingContext = createContext<Ctx | null>(null)

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft>({
    name: '',
    adult: false,
    spaces: { wardrobe: true, routines: true, hair: true, goals: true, journal: false, cycle: false },
    interests: [],
    widgets: defaultProfile.widgets,
    consents: [],
  })
  return <OnboardingContext.Provider value={{ draft, update: (patch) => setDraft((d) => ({ ...d, ...patch })) }}>{children}</OnboardingContext.Provider>
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext)
  if (!ctx) throw new Error('useOnboarding must be used inside OnboardingProvider')
  return ctx
}

const interestWidget: Record<Interest, WidgetId> = {
  'Plan my days': 'agenda',
  'Keep on top of tasks': 'tasks',
  'Plan outfits': 'look',
  'Look after my skin and hair': 'routines',
  'Reflect and journal': 'journal',
  'Work towards goals': 'goals',
}

// Sections that match what you chose move to the top of Today, in the order you chose them.
export function rankWidgets(interests: Interest[]) {
  const first = interests.map((i) => interestWidget[i])
  return [...first, ...widgetIds.filter((id) => !first.includes(id))].map((id) => ({ id, visible: true }))
}
