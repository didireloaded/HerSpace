import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { docsIn, isDateKey, longDate, type Doc } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// CAREER-15 Recommendation library. Lists the letters and referees she typed in, with who wrote them, their role and the date. Nothing is sent, no one is contacted, and no wording is written for her.
type Filter = 'all' | 'letter' | 'referee'

export default function Recommendations() {
  const p = usePalette()
  const { status, reload, docs } = useStore()
  const [filter, setFilter] = useState<Filter>('all')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Recommendations' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Recommendations' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = docsIn(docs, 'recommendation').slice().sort(byDate)
  const letters = all.filter((d) => d.type !== 'referee')
  const referees = all.filter((d) => d.type === 'referee')
  const list = filter === 'letter' ? letters : filter === 'referee' ? referees : all

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Recommendations' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        <StatusChip label="All" count={all.length} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <StatusChip label="Letters" count={letters.length} selected={filter === 'letter'} onPress={() => setFilter('letter')} />
        <StatusChip label="Referees" count={referees.length} selected={filter === 'referee'} onPress={() => setFilter('referee')} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/work/recommendations/edit?kind=letter' as Href)}>
        Add a letter
      </Action>
      <Action icon="plus" onPress={() => router.push('/life/work/recommendations/edit?kind=referee' as Href)}>
        Add a referee
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((d) => (
            <Row
              key={d.id}
              icon={d.type === 'referee' ? 'user' : 'journal'}
              title={d.title || 'Unnamed'}
              subtitle={rowSubtitle(d)}
              onPress={() => router.push(`/life/work/recommendations/edit?id=${d.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>
            {filter === 'letter' ? 'No letters yet' : filter === 'referee' ? 'No referees yet' : 'No recommendations yet'}
          </Text>
          <Small>
            Add a letter someone wrote for you, or a person who has agreed to be a referee. Nothing is filled in for you, nothing is sent and no one is contacted.
          </Small>
        </View>
      )}
    </Screen>
  )
}

function byDate(a: Doc, b: Doc) {
  const da = isDateKey(a.issuedOn) ? a.issuedOn : ''
  const db = isDateKey(b.issuedOn) ? b.issuedOn : ''
  return db.localeCompare(da) || a.title.localeCompare(b.title)
}

function rowSubtitle(d: Doc) {
  const role = [d.fields.role?.trim(), d.fields.company?.trim()].filter(Boolean).join(', ') || 'No role entered'
  const kind = d.type === 'referee' ? 'Referee' : 'Letter'
  const date = isDateKey(d.issuedOn) ? longDate(d.issuedOn) : 'No date'
  return `${kind} · ${role} · ${date}`
}
