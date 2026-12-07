import { router, useLocalSearchParams, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import type { IconName } from '@/icons'
import { goBack } from '@/hooks'
import { Card, DateBadge } from '@/kit'
import { dateKey, longDate, relativeDay, shortDate, todayKey, type Entry } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, ErrorState, LoadingState, NotFoundState, PrivacyNote } from '@/ui'
import { Frame, isWellbeingKind, kindEntries, kindTitle, letterState, type WellbeingKind } from './index'

const copy: Record<WellbeingKind, { icon: IconName; empty: string; text: string; add: string; privacy: string }> = {
  unsent: {
    icon: 'heart',
    empty: 'No unsent letters',
    text: 'Write to someone you will not send it to. It stays here.',
    add: 'New letter',
    privacy: 'Only you can read these. They stay unsent unless you decide otherwise.',
  },
  future: {
    icon: 'calendar',
    empty: 'No letters yet',
    text: 'Write to yourself and choose the day it opens.',
    add: 'New letter',
    privacy: 'Each letter opens on the day you chose. Nothing is sent to anyone else.',
  },
  achievements: {
    icon: 'star',
    empty: 'No achievements yet',
    text: 'Note what you finished or tried, in your own words.',
    add: 'Add achievement',
    privacy: 'Stored only on this phone.',
  },
  rest: {
    icon: 'moon',
    empty: 'No rest days planned',
    text: 'Pick a day to rest and add a note if you like.',
    add: 'Plan a rest day',
    privacy: 'Stored only on this phone.',
  },
}

// Lists wellbeing records of one kind. Cards show titles and dates only, never the letter or note text.
export default function WellbeingList() {
  const params = useLocalSearchParams<{ kind?: string }>()
  const p = usePalette()
  const { entries, profile, status, reload } = useStore()
  if (!profile.spaces.journal) return <SpaceOff title="Wellbeing" space="Private journal" />
  if (!isWellbeingKind(params.kind)) return <NotFoundState what="this list" onBack={goBack} />
  const kind = params.kind
  const title = kindTitle[kind]
  if (status.state === 'loading') return <Frame title={title}><LoadingState /></Frame>
  if (status.state === 'error') return <Frame title={title}><ErrorState message={status.message} onRetry={reload} /></Frame>

  const today = todayKey()
  const items = kindEntries(entries, kind)
  const c = copy[kind]

  return (
    <Frame title={title}>
      <Action icon="plus" onPress={() => router.push({ pathname: '/life/wellbeing/editor', params: { kind } })}>
        {c.add}
      </Action>
      {items.length ? (
        <View style={{ gap: space.s }}>
          {items.map((entry) => {
            const info = rowInfo(entry, kind, today)
            return (
              <Card
                key={entry.id}
                label={`${entry.title}, ${info.subtitle}`}
                onPress={() => router.push(openHref(entry, kind, today))}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.m }}
              >
                <DateBadge date={info.date} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={[type.rowTitle, { color: p.ink }]}>
                    {entry.title}
                  </Text>
                  <Text style={[type.small, { color: p.muted }]}>{info.subtitle}</Text>
                </View>
              </Card>
            )
          })}
        </View>
      ) : (
        <Empty icon={c.icon} title={c.empty} text={c.text} />
      )}
      <PrivacyNote>{c.privacy}</PrivacyNote>
    </Frame>
  )
}

function rowInfo(entry: Entry, kind: WellbeingKind, today: string): { date: string; subtitle: string } {
  if (kind === 'future') {
    const day = entry.deliverOn || entry.date
    const state = letterState(entry, today)
    if (state === 'sealed') return { date: day, subtitle: `Opens ${longDate(day)}` }
    if (state === 'ready') return { date: day, subtitle: 'Ready to open' }
    return { date: day, subtitle: `Opened ${shortDate(dateKey(new Date(entry.openedAt ?? '')))}` }
  }
  if (kind === 'unsent') return { date: entry.date, subtitle: 'Not sent' }
  if (kind === 'rest') return { date: entry.date, subtitle: relativeDay(entry.date, today) }
  return { date: entry.date, subtitle: longDate(entry.date) }
}

// Sealed letters open in the editor. Ready or opened letters open in the letter view.
function openHref(entry: Entry, kind: WellbeingKind, today: string): Href {
  if (kind === 'future' && letterState(entry, today) !== 'sealed') {
    return { pathname: '/life/wellbeing/letter', params: { id: entry.id } }
  }
  return { pathname: '/life/wellbeing/editor', params: { kind, id: entry.id } }
}
