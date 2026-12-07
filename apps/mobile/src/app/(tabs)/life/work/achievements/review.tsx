import { Stack } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { achievementCollection, oldestFirst, resultOf, tagCounts, whereOf, inRange } from '@/features/achievements'
import { isDateKey, itemsIn, longDate } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { DateField, ErrorState, LoadingState, Screen, Small } from '@/ui'

// CAREER-13 Performance review preparation. Lists your own entries in a date range, with exact tag counts. Nothing is rewritten, scored, ranked, exported or shared.
export default function AchievementReview() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Review preparation' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Review preparation' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, achievementCollection)
  const ready = isDateKey(from) && isDateKey(to)
  const reversed = ready && from > to
  const list = ready && !reversed ? all.filter((i) => inRange(i, from, to)).sort(oldestFirst) : []
  const { tags, untagged } = tagCounts(list)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Review preparation' }} />
      <Small>Pick the period your review covers. Your achievements in that period appear below, in date order, exactly as you wrote them.</Small>
      <DateField label="From" value={from} onChange={setFrom} />
      <DateField label="To" value={to} onChange={setTo} />

      {!all.length ? (
        <Notice1 title="No achievements yet" text="Add achievements first. Nothing is filled in for you." />
      ) : !ready ? (
        <Small>Choose both dates to see your achievements.</Small>
      ) : reversed ? (
        <Small>The from date is after the to date.</Small>
      ) : !list.length ? (
        <Notice1 title="Nothing in this period" text={`No achievements are dated between ${longDate(from)} and ${longDate(to)}.`} />
      ) : (
        <>
          <View style={{ gap: space.xs }}>
            <Text style={[type.cardTitle, { color: p.ink }]}>
              {list.length} {list.length === 1 ? 'achievement' : 'achievements'}
            </Text>
            <Small>{`${longDate(from)} to ${longDate(to)}`}</Small>
          </View>

          <View style={{ gap: space.xs }}>
            <Text style={[type.rowTitle, { color: p.ink }]}>Counts by tag</Text>
            {tags.map((t) => (
              <Text key={t.label} style={[type.body, { color: p.ink }]}>{`${t.label}: ${t.count}`}</Text>
            ))}
            {untagged ? <Text style={[type.body, { color: p.ink }]}>{`No tag: ${untagged}`}</Text> : null}
            {!tags.length ? <Small>None of these have tags.</Small> : null}
          </View>

          <View style={{ gap: space.l }}>
            {list.map((i) => (
              <View key={i.id} style={{ gap: space.xs }}>
                <Text style={[type.small, { color: p.muted }]}>{[longDate(i.date), whereOf(i)].filter(Boolean).join(' · ')}</Text>
                <Text style={[type.rowTitle, { color: p.ink }]}>{i.name}</Text>
                {resultOf(i) ? <Text style={[type.body, { color: p.ink }]}>{`Result: ${resultOf(i)}`}</Text> : null}
                {i.tags.length ? <Text style={[type.small, { color: p.muted }]}>{`Tags: ${i.tags.join(', ')}`}</Text> : null}
                {i.link ? <Text style={[type.small, { color: p.muted }]} selectable>{`Evidence: ${i.link}`}</Text> : null}
                {i.notes.trim() ? <Text style={[type.body, { color: p.ink }]}>{`Notes: ${i.notes.trim()}`}</Text> : null}
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  )
}

function Notice1({ title, text }: { title: string; text: string }) {
  const p = usePalette()
  return (
    <View style={{ gap: space.s, paddingVertical: space.m }}>
      <Text style={[type.rowTitle, { color: p.ink }]}>{title}</Text>
      <Small>{text}</Small>
    </View>
  )
}
