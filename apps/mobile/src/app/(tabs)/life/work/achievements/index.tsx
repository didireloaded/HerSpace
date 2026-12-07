import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { achievementCollection, allTags, allYears, hasTag, newestFirst, whereOf, yearOf } from '@/features/achievements'
import { itemsIn, longDate } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, ErrorState, ListGroup, LoadingState, Row, Screen, Small, TextAction } from '@/ui'

// CAREER-01 Career achievement portfolio. Lists what she entered, newest first. Nothing is rewritten, scored, ranked or shared.
export default function Achievements() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [year, setYear] = useState('')
  const [tag, setTag] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Achievements' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Achievements' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, achievementCollection)
  const years = allYears(all)
  const tags = allTags(all)
  const list = all.filter((i) => (!year || yearOf(i) === year) && (!tag || hasTag(i, tag))).sort(newestFirst)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Achievements' }} />
      <Action icon="plus" onPress={() => router.push('/life/work/achievements/edit' as Href)}>
        Add achievement
      </Action>
      {all.length ? (
        <TextAction icon="right" onPress={() => router.push('/life/work/achievements/review' as Href)}>
          Prepare for a review
        </TextAction>
      ) : null}

      {years.length > 1 ? (
        <Filter label="Year">
          <Chip label="All years" selected={!year} onPress={() => setYear('')} />
          {years.map((y) => (
            <Chip key={y} label={y} selected={year === y} onPress={() => setYear(year === y ? '' : y)} />
          ))}
        </Filter>
      ) : null}
      {tags.length ? (
        <Filter label="Tag">
          <Chip label="All tags" selected={!tag} onPress={() => setTag('')} />
          {tags.map((t) => (
            <Chip key={t} label={t} selected={tag.toLowerCase() === t.toLowerCase()} onPress={() => setTag(tag.toLowerCase() === t.toLowerCase() ? '' : t)} />
          ))}
        </Filter>
      ) : null}

      {list.length ? (
        <ListGroup>
          {list.map((i) => (
            <Row
              key={i.id}
              icon="star"
              title={i.name || 'Untitled achievement'}
              subtitle={[i.date ? longDate(i.date) : 'No date', whereOf(i)].filter(Boolean).join(' · ')}
              onPress={() => router.push(`/life/work/achievements/edit?id=${i.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'Nothing matches' : 'No achievements yet'}</Text>
          <Small>
            {all.length
              ? 'Clear the year or tag filter to see everything you have added.'
              : 'Add what you did, when, and where, in your own words. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  const p = usePalette()
  return (
    <View style={{ gap: space.xs }}>
      <Text style={[type.small, { color: p.muted }]}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
        {children}
      </ScrollView>
    </View>
  )
}
