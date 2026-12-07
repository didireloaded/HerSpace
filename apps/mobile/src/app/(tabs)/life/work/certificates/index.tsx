import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { daysBetween, docsIn, isDateKey, relativeDay, todayKey, type Doc } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// CAREER-10 and LEARN-13 Certificates. Only what she typed is shown. Renewal dates are the ones printed on her certificates; nothing is looked up or worked out for her.
type Filter = 'all' | 'soon' | 'passed'

export default function Certificates() {
  const p = usePalette()
  const { status, reload, docs } = useStore()
  const [filter, setFilter] = useState<Filter>('all')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Certificates' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Certificates' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const all = docsIn(docs, 'certificate').slice().sort(byRenewal)
  const soon = all.filter((d) => isDateKey(d.renewOn) && daysBetween(today, d.renewOn) >= 0 && daysBetween(today, d.renewOn) <= 90)
  const passed = all.filter((d) => isDateKey(d.renewOn) && daysBetween(today, d.renewOn) < 0)
  const list = filter === 'soon' ? soon : filter === 'passed' ? passed : all

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Certificates' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        <StatusChip label="All" count={all.length} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <StatusChip label="Renewing soon" count={soon.length} selected={filter === 'soon'} onPress={() => setFilter('soon')} />
        <StatusChip label="Passed" count={passed.length} selected={filter === 'passed'} onPress={() => setFilter('passed')} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/work/certificates/edit' as Href)}>
        Add certificate
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((d) => (
            <Row
              key={d.id}
              icon="journal"
              title={d.title || 'Untitled certificate'}
              subtitle={rowSubtitle(d, today)}
              onPress={() => router.push(`/life/work/certificates/edit?id=${d.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>
            {filter === 'soon' ? 'Nothing renewing within 90 days' : filter === 'passed' ? 'No renewal dates have passed' : 'No certificates yet'}
          </Text>
          <Small>
            {filter === 'all'
              ? 'Add a certificate with its issuer and the renewal date printed on it. Nothing is filled in for you.'
              : 'This list uses the renewal dates you entered.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function byRenewal(a: Doc, b: Doc) {
  const da = isDateKey(a.renewOn) ? a.renewOn : '9999-12-31'
  const db = isDateKey(b.renewOn) ? b.renewOn : '9999-12-31'
  return da.localeCompare(db) || a.title.localeCompare(b.title)
}

function rowSubtitle(d: Doc, today: string) {
  const issuer = d.fields.issuer?.trim() || 'No issuer entered'
  const renews = isDateKey(d.renewOn) ? `Renews ${relativeDay(d.renewOn, today)}` : 'No renewal date'
  return `${issuer} · ${renews}`
}
