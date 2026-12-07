import { router, Stack } from 'expo-router'
import type { ReactNode } from 'react'
import type { DataOf } from '@/db'
import { LinkRow } from '@/kit'
import { readDate, relativeDay, todayKey, type Entry, type EntryType } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { ErrorState, LoadingState, PrivacyNote, Screen } from '@/ui'

// Shared helpers for the wellbeing screens. They live in this route file because app/ only holds routes.

export const wellbeingKinds = ['unsent', 'future', 'achievements', 'rest'] as const
export type WellbeingKind = (typeof wellbeingKinds)[number]
export const isWellbeingKind = (value: unknown): value is WellbeingKind =>
  typeof value === 'string' && (wellbeingKinds as readonly string[]).includes(value)

// Each kind is a journal entry type, so every wellbeing record stays in the existing journal store.
export const kindType: Record<WellbeingKind, EntryType> = {
  unsent: 'unsent-letter',
  future: 'future-letter',
  achievements: 'achievement',
  rest: 'rest-day',
}

export const kindTitle: Record<WellbeingKind, string> = {
  unsent: 'Unsent letters',
  future: 'Letters to future you',
  achievements: 'Achievements',
  rest: 'Rest days',
}

export const futureLetterTitle = 'Letter to future you'
export const restDayTitle = 'Rest day'

export function kindOf(entry: Entry): WellbeingKind | null {
  const type = entry.type ?? 'note'
  return wellbeingKinds.find((kind) => kindType[kind] === type) ?? null
}

// Upcoming letters and rest days read top down by their day. Everything else is newest first.
export function kindEntries(entries: Entry[], kind: WellbeingKind): Entry[] {
  const type = kindType[kind]
  const day = (e: Entry) => (kind === 'future' ? e.deliverOn || e.date : e.date)
  const upcoming = kind === 'future' || kind === 'rest'
  return entries
    .filter((e) => (e.type ?? 'note') === type)
    .sort((a, b) => (upcoming ? day(a).localeCompare(day(b)) : day(b).localeCompare(day(a))) || a.createdAt.localeCompare(b.createdAt))
}

export type LetterState = 'sealed' | 'ready' | 'opened'

// Sealed until the chosen day, ready on that day, opened once the user has read it.
export function letterState(entry: Entry, today = todayKey()): LetterState {
  if (entry.openedAt) return 'opened'
  return entry.deliverOn && entry.deliverOn > today ? 'sealed' : 'ready'
}

// Local notification at 9am on the chosen day. The text is neutral and never includes letter content.
export function letterReminder(day: string) {
  const when = readDate(day)
  when.setHours(9, 0, 0, 0)
  return { title: 'Her Space', body: 'A note is ready', when: { at: when }, category: 'tasks' as const }
}

// Copies every stored field of an entry so a wellbeing save never drops its type or delivery date.
export function entryData(entry: Entry, patch: Partial<DataOf<'entry'>> = {}): DataOf<'entry'> {
  return {
    title: entry.title,
    body: entry.body,
    date: entry.date,
    mood: entry.mood,
    tags: entry.tags,
    photos: entry.photos,
    audio: entry.audio,
    prompt: entry.prompt,
    type: entry.type,
    deliverOn: entry.deliverOn,
    openedAt: entry.openedAt,
    ...patch,
  }
}

export function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Stack.Screen options={{ title }} />
      <Screen>{children}</Screen>
    </>
  )
}

export default function Wellbeing() {
  const { entries, profile, status, reload } = useStore()
  if (!profile.spaces.journal) return <SpaceOff title="Wellbeing" space="Private journal" />
  if (status.state === 'loading') return <Frame title="Wellbeing"><LoadingState /></Frame>
  if (status.state === 'error') return <Frame title="Wellbeing"><ErrorState message={status.message} onRetry={reload} /></Frame>

  const today = todayKey()
  const unsent = kindEntries(entries, 'unsent')
  const future = kindEntries(entries, 'future')
  const achievements = kindEntries(entries, 'achievements')
  const rest = kindEntries(entries, 'rest')
  const ready = future.filter((e) => letterState(e, today) === 'ready').length
  const waiting = future.filter((e) => letterState(e, today) === 'sealed').length
  const nextRest = rest.find((e) => e.date >= today)
  const futureParts = [ready ? `${ready} ready to open` : '', waiting ? `${waiting} waiting` : ''].filter(Boolean)

  const open = (kind: WellbeingKind) => router.push({ pathname: '/life/wellbeing/[kind]', params: { kind } })

  return (
    <Frame title="Wellbeing">
      <LinkRow
        icon="heart"
        title="Unsent letters"
        subtitle={unsent.length ? `${unsent.length} ${unsent.length === 1 ? 'letter' : 'letters'}` : 'None yet'}
        onPress={() => open('unsent')}
      />
      <LinkRow
        icon="calendar"
        title="Letters to future you"
        subtitle={futureParts.join(', ') || 'None yet'}
        onPress={() => open('future')}
      />
      <LinkRow
        icon="star"
        title="Achievements"
        subtitle={achievements.length ? `${achievements.length} saved` : 'None yet'}
        onPress={() => open('achievements')}
      />
      <LinkRow
        icon="moon"
        title="Rest days"
        subtitle={nextRest ? `Next: ${relativeDay(nextRest.date, today)}` : 'None planned'}
        onPress={() => open('rest')}
      />
      <PrivacyNote>Stored only on this phone. Nothing here is sent to anyone.</PrivacyNote>
    </Frame>
  )
}
