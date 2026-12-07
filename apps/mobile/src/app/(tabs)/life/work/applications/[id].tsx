import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { goBack } from '@/hooks'
import { itemsIn, longDate } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, NotFoundState, Row, Screen, SectionHead, Small } from '@/ui'

// CAREER-03 application detail. Shows what she entered and its dated status history, newest first. No scoring, advice or tracking.
const statusLabels: Record<string, string> = { saved: 'Saved', applied: 'Applied', interview: 'Interview', offered: 'Offered', closed: 'Closed' }

function readHistory(text: string | undefined) {
  try {
    const list = JSON.parse(text ?? '[]')
    return Array.isArray(list)
      ? (list as { status?: unknown; on?: unknown }[])
          .filter((s) => typeof s?.status === 'string' && typeof s?.on === 'string')
          .map((s) => ({ status: s.status as string, on: s.on as string }))
      : []
  } catch {
    return []
  }
}

export default function ApplicationView() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload } = useStore()
  const [linkError, setLinkError] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Application' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Application' }} />
        <LoadingState rows={3} />
      </Screen>
    )
  const item = itemsIn(items, 'application').find((i) => i.id === id)
  if (!item)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Application' }} />
        <NotFoundState what="application" onBack={goBack} />
      </Screen>
    )

  const history = readHistory(item.fields.history).reverse()
  const details: [string, string][] = [
    ['Company', item.fields.company],
    ['Where you found it', item.fields.source],
    ['Closing date', item.until ? longDate(item.until) : ''],
    ['Date applied', item.date ? longDate(item.date) : ''],
    ['How it ended', item.status === 'closed' ? item.fields.outcome : ''],
  ].filter((d): d is [string, string] => !!d[1])

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Application' }} />
      <View style={{ gap: space.xs }}>
        <Text style={[type.cardTitle, { color: p.ink }]}>{item.name}</Text>
        <Text style={[type.small, { color: p.muted }]}>{statusLabels[item.status] ?? item.status}</Text>
      </View>

      {details.length ? (
        <ListGroup>
          {details.map(([label, value]) => (
            <Row key={label} title={value} subtitle={label} />
          ))}
        </ListGroup>
      ) : null}

      {item.link ? (
        <>
          <Action secondary icon="link" onPress={() => void Linking.openURL(item.link).catch(() => setLinkError('Couldn’t open that link.'))}>
            Open link
          </Action>
          {linkError ? <Small>{linkError}</Small> : null}
        </>
      ) : null}

      {item.notes ? (
        <View style={{ gap: space.xs }}>
          <SectionHead title="Notes" />
          <Text style={[type.body, { color: p.ink }]}>{item.notes}</Text>
        </View>
      ) : null}

      <View style={{ gap: space.s }}>
        <SectionHead title="Status history" />
        {history.length ? (
          <ListGroup>
            {history.map((h, i) => (
              <Row key={`${h.on}-${h.status}-${i}`} title={statusLabels[h.status] ?? h.status} subtitle={longDate(h.on)} />
            ))}
          </ListGroup>
        ) : (
          <Small>No status changes recorded for this application.</Small>
        )}
      </View>

      <Action icon="edit" onPress={() => router.push(`/life/work/applications/edit?id=${item.id}` as Href)}>
        Edit
      </Action>
    </Screen>
  )
}
