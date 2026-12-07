import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { docsIn } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Photo, PrivacyNote, Row, Screen, Small } from '@/ui'
import { travelDocTypes, type TravelDocType } from '@/features/travel-documents'

// TRAVEL-01 and TRAVEL-08 travel document vault. Photos of passports, insurance and tickets are kept on this phone. Nothing is read from them, no expiry is tracked and nothing is uploaded.
export default function TravelDocuments() {
  const p = usePalette()
  const { status, reload, docs, projects } = useStore()
  const [filter, setFilter] = useState<TravelDocType | 'all'>('all')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Travel documents' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Travel documents' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = docsIn(docs, 'travel')
  const used = travelDocTypes.filter((t) => all.some((d) => d.type === t))
  const list = all
    .filter((d) => filter === 'all' || d.type === filter)
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Travel documents' }} />
      <PrivacyNote>
        Photos stay on this phone and are not uploaded. The photo file itself is not encrypted. Don’t type passport or policy numbers into notes.
      </PrivacyNote>

      {used.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          <StatusChip label="All" count={all.length} selected={filter === 'all'} onPress={() => setFilter('all')} />
          {used.map((t) => (
            <StatusChip
              key={t}
              label={t}
              count={all.filter((d) => d.type === t).length}
              selected={filter === t}
              onPress={() => setFilter(t)}
            />
          ))}
        </View>
      ) : null}

      <Action icon="camera" onPress={() => router.push('/life/travel/documents/edit' as Href)}>
        Add document
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((d) => {
            const trip = d.refId ? projects.find((t) => t.id === d.refId) : undefined
            return (
              <Row
                key={d.id}
                icon="archive"
                title={d.title || 'Untitled document'}
                subtitle={[d.type || 'No type', trip ? trip.title : ''].filter(Boolean).join(' · ')}
                onPress={() => router.push(`/life/travel/documents/edit?id=${d.id}` as Href)}
                right={
                  d.file ? (
                    <View style={{ width: 44, height: 44, borderRadius: radius.media, overflow: 'hidden', backgroundColor: p.fill }}>
                      <Photo uri={d.file} label={`Photo of ${d.title || 'document'}`} />
                    </View>
                  ) : undefined
                }
              />
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? `No ${filter} documents` : 'No travel documents yet'}</Text>
          <Small>
            {all.length
              ? 'Pick another type above, or add one.'
              : 'Take a photo of a passport page, an insurance policy or a ticket, or choose one from your library. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}
