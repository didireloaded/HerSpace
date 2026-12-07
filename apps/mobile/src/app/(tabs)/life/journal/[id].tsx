import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useEffect, useRef } from 'react'
import { ScrollView, Text, useWindowDimensions, View } from 'react-native'
import { AudioClip } from '@/audio'
import { goBack } from '@/hooks'
import { Card, DateBadge, Tag } from '@/kit'
import { dateLabel, moodLabels } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { gutter, radius, space, type, usePalette } from '@/theme'
import { Action, NotFoundState, Photo, PrivacyNote, Screen, Small } from '@/ui'
import { kindOf, letterState } from '../wellbeing'

// J03 Entry detail: date and mood up top, the writing on one white reading surface, photos at full width.
export default function EntryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const p = usePalette()
  const { width } = useWindowDimensions()
  const { entries, profile } = useStore()
  // Deleted from the editor while open: leave instead of showing "isn't here".
  const seen = useRef(false)
  const exists = entries.some((e) => e.id === id)
  useEffect(() => {
    if (exists) seen.current = true
    else if (seen.current) goBack()
  }, [exists])
  if (!profile.spaces.journal) return <SpaceOff title="Journal" space="Private journal" />
  const entry = entries.find((e) => e.id === id)
  if (!entry)
    return (
      <Screen>
        <NotFoundState what="entry" onBack={goBack} />
      </Screen>
    )
  // A sealed future letter shows only its delivery day: no title, body, photos or edit until it opens.
  if (entry.type === 'future-letter' && letterState(entry) === 'sealed')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Sealed letter' }} />
        <Card style={{ gap: space.s }}>
          <Text accessibilityRole="header" style={[type.section, { color: p.ink, fontWeight: '500' }]}>
            Sealed letter
          </Text>
          <Small>{`Opens on ${dateLabel(entry.deliverOn ?? entry.date, { weekday: 'long', day: 'numeric', month: 'long' })}`}</Small>
        </Card>
        <PrivacyNote>Open it from Wellbeing on the day you chose.</PrivacyNote>
      </Screen>
    )
  const wellbeingKind = kindOf(entry)
  return (
    <Screen>
      <Stack.Screen options={{ title: entry.date ? dateLabel(entry.date, { day: 'numeric', month: 'short' }) : 'Entry' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
        {entry.date ? <DateBadge date={entry.date} /> : null}
        <View style={{ flex: 1, gap: 6 }}>
          <Text accessibilityRole="header" style={[type.section, { color: p.ink, fontWeight: '500' }]}>
            {entry.title}
          </Text>
          {entry.date || entry.mood ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              {entry.date ? <Small>{dateLabel(entry.date, { weekday: 'long' })}</Small> : null}
              {entry.mood ? <Tag icon="sun" label={`Feeling ${moodLabels[entry.mood].toLowerCase()}`} /> : null}
            </View>
          ) : null}
        </View>
      </View>

      {entry.audio ? <AudioClip uri={entry.audio} /> : null}

      {entry.body || (entry.prompt && entry.prompt !== entry.title) ? (
        <Card style={{ gap: space.m }}>
          {entry.prompt && entry.prompt !== entry.title ? <Small>{entry.prompt}</Small> : null}
          {entry.body ? (
            <Text style={[type.body, { color: p.ink, lineHeight: 25 }]} selectable>
              {entry.body}
            </Text>
          ) : null}
        </Card>
      ) : null}

      {entry.photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }} style={{ overflow: 'visible' }}>
          {entry.photos.map((uri, i) => (
            <View
              key={uri}
              style={{ width: entry.photos.length === 1 ? width - gutter * 2 : 240, aspectRatio: 1, borderRadius: radius.media, overflow: 'hidden', backgroundColor: p.fill }}
            >
              <Photo uri={uri} label={`Photo ${i + 1} of ${entry.photos.length}`} />
            </View>
          ))}
        </ScrollView>
      )}

      {entry.tags.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {entry.tags.map((t) => (
            <Tag key={t} icon="tag" label={t} />
          ))}
        </View>
      )}

      <Action
        icon="edit"
        onPress={() =>
          router.push(
            (wellbeingKind
              ? { pathname: '/life/wellbeing/editor', params: { kind: wellbeingKind, id: entry.id } }
              : { pathname: '/entry', params: { id: entry.id } }) as Href,
          )
        }
      >
        Edit entry
      </Action>
      <PrivacyNote>Only you can read this entry.</PrivacyNote>
    </Screen>
  )
}
