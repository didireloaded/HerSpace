import { router, Stack, useLocalSearchParams } from 'expo-router'
import { ScrollView, Text, View } from 'react-native'
import { AudioClip } from '@/audio'
import { goBack } from '@/hooks'
import { dateLabel, moodLabels } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, NotFoundState, Photo, PrivacyNote, Screen, Small } from '@/ui'

// J03 Entry detail
export default function EntryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const p = usePalette()
  const { entries, profile } = useStore()
  if (!profile.spaces.journal) return <SpaceOff title="Journal" space="Private journal" />
  const entry = entries.find((e) => e.id === id)
  if (!entry)
    return (
      <Screen>
        <NotFoundState what="entry" onBack={goBack} />
      </Screen>
    )
  return (
    <Screen>
      <Stack.Screen options={{ title: entry.date ? dateLabel(entry.date, { day: 'numeric', month: 'short' }) : 'Entry' }} />
      <View style={{ gap: space.xs }}>
        <Text accessibilityRole="header" style={[type.greeting, { color: p.ink }]}>
          {entry.title}
        </Text>
        <Small>{[entry.date ? dateLabel(entry.date) : '', entry.mood ? `Feeling ${moodLabels[entry.mood].toLowerCase()}` : ''].filter(Boolean).join(' · ')}</Small>
      </View>
      {entry.prompt && entry.prompt !== entry.title ? <Small>Prompt: {entry.prompt}</Small> : null}
      {entry.audio ? <AudioClip uri={entry.audio} /> : null}
      {entry.body ? <Text style={[type.body, { color: p.ink, lineHeight: 24 }]} selectable>{entry.body}</Text> : null}
      {entry.photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
          {entry.photos.map((uri, i) => (
            <View key={uri} style={{ width: 200, height: 200, borderRadius: radius.media, overflow: 'hidden' }}>
              <Photo uri={uri} label={`Photo ${i + 1} of ${entry.photos.length}`} />
            </View>
          ))}
        </ScrollView>
      )}
      {entry.tags.length > 0 && <Small>{entry.tags.map((t) => `#${t}`).join('  ')}</Small>}
      <Action icon="edit" onPress={() => router.push({ pathname: '/entry', params: { id: entry.id } })}>
        Edit
      </Action>
      <PrivacyNote>Only you can read this entry.</PrivacyNote>
    </Screen>
  )
}
