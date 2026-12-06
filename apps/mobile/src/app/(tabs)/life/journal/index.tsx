import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { longDate, moodLabels } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, Empty, ListGroup, PrivacyNote, Row, Screen, SearchField, TextAction } from '@/ui'

// J01 Journal
export default function Journal() {
  const { entries, profile } = useStore()
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')
  if (!profile.spaces.journal) return <SpaceOff title="Journal" space="Private journal" />
  const q = query.trim().toLowerCase()
  const tags = [...new Set(entries.flatMap((e) => e.tags))].sort()
  const shown = entries
    .filter((e) => `${e.title} ${e.body} ${e.tags.join(' ')}`.toLowerCase().includes(q) && (!tag || e.tags.includes(tag)))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  return (
    <Screen>
      <View style={{ gap: space.m }}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search your entries" />
        {tags.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {tags.map((t) => (
              <Chip key={t} label={`#${t}`} selected={tag === t} onPress={() => setTag(tag === t ? '' : t)} />
            ))}
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <Action icon="plus" style={{ flex: 1 }} onPress={() => router.push('/entry')}>
            New entry
          </Action>
          <Action secondary icon="mic" style={{ flex: 1 }} onPress={() => router.push('/record')}>
            Voice note
          </Action>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <PrivacyNote>Stored only on this phone</PrivacyNote>
          <TextAction onPress={() => router.push('/life/journal/moods')}>Mood history</TextAction>
        </View>
      </View>
      {shown.length ? (
        <ListGroup>
          {shown.map((entry) => (
            <Row
              key={entry.id}
              icon={entry.audio ? 'mic' : 'journal'}
              tone="stone"
              title={entry.title}
              subtitle={[entry.date ? longDate(entry.date) : '', entry.mood ? moodLabels[entry.mood] : ''].filter(Boolean).join(' · ')}
              onPress={() => router.push({ pathname: '/life/journal/[id]', params: { id: entry.id } })}
            />
          ))}
        </ListGroup>
      ) : (
        <Empty
          icon="journal"
          title={q || tag ? 'No matching entries' : 'No entries yet'}
          text={q || tag ? 'Try another search or tag.' : 'Start with a thought you’d like to keep.'}
        />
      )}
    </Screen>
  )
}
