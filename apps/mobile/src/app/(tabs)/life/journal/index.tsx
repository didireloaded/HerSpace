import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '@/icons'
import { Card, DateBadge, LinkRow, SectionTitle, Tag } from '@/kit'
import { dateLabel, moodLabels, type Entry } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, Empty, Photo, PrivacyNote, Screen, SearchField } from '@/ui'
import { letterState } from '../wellbeing'

// A future letter stays sealed until its day: its title, body, photos and voice note are hidden everywhere in the journal.
const sealedLetter = (e: Entry) => e.type === 'future-letter' && letterState(e) === 'sealed'

// J01 Journal: newest first, grouped by month. Cards show the title and what's attached, never the body text.
export default function Journal() {
  const { entries, moods, profile } = useStore()
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')
  if (!profile.spaces.journal) return <SpaceOff title="Journal" space="Private journal" />
  const q = query.trim().toLowerCase()
  const tags = [...new Set(entries.flatMap((e) => e.tags))].sort()
  const shown = entries
    .filter((e) => {
      const hidden = sealedLetter(e)
      const text = `${hidden ? '' : `${e.title} ${e.body}`} ${e.tags.join(' ')}`.toLowerCase()
      return text.includes(q) && (!tag || e.tags.includes(tag))
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const months: { key: string; title: string; items: Entry[] }[] = []
  for (const e of shown) {
    const key = e.date.slice(0, 7)
    const last = months[months.length - 1]
    if (last?.key === key) last.items.push(e)
    else months.push({ key, title: e.date ? dateLabel(e.date, { month: 'long', year: 'numeric' }) : 'No date', items: [e] })
  }
  // Same sources as the Mood history screen: check-ins with a mood plus entries with a mood.
  const logged = moods.filter((m) => m.mood).length + entries.filter((e) => e.mood).length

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
        <LinkRow
          icon="heart"
          title="Mood history"
          subtitle={logged ? `${logged} ${logged === 1 ? 'mood' : 'moods'} logged` : undefined}
          onPress={() => router.push('/life/journal/moods')}
        />
      </View>

      {months.length ? (
        months.map((m) => (
          <View key={m.key}>
            <SectionTitle title={m.title} />
            <View style={{ gap: space.s }}>
              {m.items.map((entry) => (
                <EntryCard key={entry.id} entry={entry} />
              ))}
            </View>
          </View>
        ))
      ) : (
        <Empty
          icon="journal"
          title={q || tag ? 'No matching entries' : 'No entries yet'}
          text={q || tag ? 'Try another search or tag.' : 'Start with a thought you’d like to keep.'}
        />
      )}

      <PrivacyNote>Your journal is stored only on this phone.</PrivacyNote>
    </Screen>
  )
}

function EntryCard({ entry }: { entry: Entry }) {
  const p = usePalette()
  const sealed = sealedLetter(entry)
  const title = sealed ? 'Sealed letter' : entry.title
  const cover = sealed ? undefined : entry.photos[0]
  const photos = sealed ? 0 : entry.photos.length
  const attached = sealed
    ? []
    : [entry.mood ? moodLabels[entry.mood] : '', entry.audio ? 'Voice note' : '', photos ? `${photos} ${photos === 1 ? 'photo' : 'photos'}` : ''].filter(Boolean)
  return (
    <Card
      label={[title, entry.date ? dateLabel(entry.date) : '', ...attached].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/life/journal/[id]', params: { id: entry.id } })}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, padding: space.m }}
    >
      {entry.date ? (
        <DateBadge date={entry.date} />
      ) : (
        <View style={{ width: 52, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: p.sage }}>
          <Icon name="journal" size={20} color={p.accent} />
        </View>
      )}
      <View style={{ flex: 1, gap: 6 }}>
        <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink }]}>
          {title}
        </Text>
        {!sealed && (entry.mood || entry.audio || photos > 1) ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {entry.mood ? <Tag icon="sun" label={moodLabels[entry.mood]} /> : null}
            {entry.audio ? <Tag icon="mic" label="Voice" /> : null}
            {photos > 1 ? <Tag icon="image" label={String(photos)} /> : null}
          </View>
        ) : null}
      </View>
      {cover ? (
        <View style={{ width: 56, height: 56, borderRadius: 16, overflow: 'hidden', backgroundColor: p.fill }}>
          <Photo uri={cover} />
        </View>
      ) : null}
    </Card>
  )
}
