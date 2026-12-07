import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { docsIn, isDateKey, longDate } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Photo, PrivacyNote, Row, Screen, Small } from '@/ui'
import { vaultTypes, type VaultType } from '@/features/vault'

// LIFE-01 document vault and LIFE-05 scanner. Photos of documents are kept on this phone and filed by the type you pick. No text is read from the photo and nothing is uploaded or reminded.
export default function Vault() {
  const p = usePalette()
  const { status, reload, docs } = useStore()
  const [filter, setFilter] = useState<VaultType | 'all'>('all')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Document vault' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Document vault' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = docsIn(docs, 'personal')
  const list = all
    .filter((d) => filter === 'all' || d.type === filter)
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Document vault' }} />
      <PrivacyNote>
        Photos stay on this phone and are not uploaded. Don’t type ID, passport or card numbers into notes. The photo file itself is not encrypted.
      </PrivacyNote>

      {all.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          <StatusChip label="All" count={all.length} selected={filter === 'all'} onPress={() => setFilter('all')} />
          {vaultTypes.map((t) => (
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

      <Action icon="camera" onPress={() => router.push('/life/admin/vault/edit' as Href)}>
        Add document
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((d) => (
            <Row
              key={d.id}
              icon="archive"
              title={d.title || 'Untitled document'}
              subtitle={[d.type || 'No type', isDateKey(d.issuedOn) ? `issued ${longDate(d.issuedOn)}` : ''].filter(Boolean).join(' · ')}
              onPress={() => router.push(`/life/admin/vault/edit?id=${d.id}` as Href)}
              right={
                d.file ? (
                  <View style={{ width: 44, height: 44, borderRadius: radius.media, overflow: 'hidden', backgroundColor: p.fill }}>
                    <Photo uri={d.file} label={`Photo of ${d.title || 'document'}`} />
                  </View>
                ) : undefined
              }
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? `No ${filter} documents` : 'No documents yet'}</Text>
          <Small>
            {all.length
              ? 'Pick another type above, or add one.'
              : 'Take a photo of a certificate, contract or letter, or choose one from your library. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}
