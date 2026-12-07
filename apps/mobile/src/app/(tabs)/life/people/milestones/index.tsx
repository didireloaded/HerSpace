import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { anniversaryText, anniversaryYears, byNewest, MILESTONE, yearOf } from '@/features/milestones'
import { itemsIn, longDate, peopleOf, todayKey, type Item } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Chip, ErrorState, LoadingState, Photo, Screen, Small } from '@/ui'

// SOCIAL-06 Relationship milestone timeline. Dated memories she types in, newest first. No reminders, scores or sharing.
export default function Milestones() {
  const p = usePalette()
  const { status, reload, items, people } = useStore()
  const [personId, setPersonId] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Milestones' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Milestones' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, MILESTONE)
  const friends = peopleOf(people, 'friend')
  const nameOf = (id: string) => friends.find((f) => f.id === id)?.name ?? ''
  const withMilestones = friends.filter((f) => all.some((m) => m.personId === f.id))
  const active = withMilestones.some((f) => f.id === personId) ? personId : ''
  const shown = all.filter((m) => !active || m.personId === active).sort(byNewest)
  const today = todayKey()

  const years: string[] = []
  for (const m of shown) if (!years.includes(yearOf(m.date))) years.push(yearOf(m.date))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Milestones' }} />
      <Small>Private memories on this phone. Nothing is sent, scored or reminded.</Small>
      <Action icon="plus" onPress={() => router.push('/life/people/milestones/edit' as Href)}>
        Add milestone
      </Action>

      {withMilestones.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          <Chip label="Everyone" selected={!active} onPress={() => setPersonId('')} />
          {withMilestones.map((f) => (
            <Chip key={f.id} label={f.name} selected={active === f.id} onPress={() => setPersonId(f.id)} />
          ))}
        </View>
      ) : null}

      {shown.length ? (
        years.map((year) => (
          <View key={year} style={{ gap: space.s }}>
            <Text accessibilityRole="header" style={[type.cardTitle, { color: p.ink }]}>
              {year}
            </Text>
            {shown
              .filter((m) => yearOf(m.date) === year)
              .map((m) => (
                <Entry key={m.id} item={m} person={nameOf(m.personId)} today={today} />
              ))}
          </View>
        ))
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'No milestones for this person' : 'No milestones yet'}</Text>
          <Small>
            {all.length
              ? 'Choose Everyone to see the rest.'
              : 'Add the moments you want to keep, such as the day you met or a trip together. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function Entry({ item, person, today }: { item: Item; person: string; today: string }) {
  const p = usePalette()
  const years = anniversaryYears(item.date, today)
  const title = item.name || 'Untitled milestone'
  const line = [longDate(item.date), person].filter(Boolean).join(' · ')
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${line}${years ? `, ${anniversaryText(years)}` : ''}`}
      onPress={() => router.push(`/life/people/milestones/edit?id=${item.id}` as Href)}
      style={({ pressed }) => [styles.entry, { backgroundColor: pressed ? p.fill : p.surface, borderColor: p.line }]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>{title}</Text>
        <Text style={[type.small, { color: p.muted }]}>{line}</Text>
        {years ? <Text style={[type.small, { color: p.accent, fontWeight: '600' }]}>{anniversaryText(years)}</Text> : null}
      </View>
      {item.photo ? (
        <View style={styles.thumb}>
          <Photo uri={item.photo} label={`Photo for ${title}`} />
        </View>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    minHeight: 56,
    padding: space.m,
    borderRadius: radius.compact,
    borderWidth: StyleSheet.hairlineWidth,
  },
  thumb: { width: 48, height: 48, borderRadius: 12, overflow: 'hidden' },
})
