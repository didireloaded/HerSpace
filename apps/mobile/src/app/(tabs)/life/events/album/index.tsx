import { router, Stack, type Href } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { isDateKey, itemsIn, longDate, plural } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Empty, ErrorState, LoadingState, Photo, PrivacyNote, Screen, Small } from '@/ui'

// EVENT-14 event photography album: one album per occasion, including archived ones. Only photos you add appear. No sharing, no face recognition, no automatic tagging, no camera-roll import.
export default function Albums() {
  const p = usePalette()
  const { status, reload, projects, items } = useStore()
  const header = <Stack.Screen options={{ title: 'Event albums' }} />

  if (status.state === 'error')
    return (
      <Screen>
        {header}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {header}
        <LoadingState rows={3} />
      </Screen>
    )

  const occasions = projects
    .filter((x) => x.kind === 'occasion')
    .sort((a, b) => Number(a.archived) - Number(b.archived) || b.date.localeCompare(a.date))
  const photos = itemsIn(items, 'event-photo')

  return (
    <Screen>
      {header}
      <PrivacyNote>Albums are private and stay on this phone. There is no sharing here. Photos are not scanned, tagged or matched to faces.</PrivacyNote>
      {occasions.length ? (
        occasions.map((o) => {
          const mine = photos.filter((i) => i.refId === o.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          const title = o.title || 'Untitled occasion'
          const strip = mine.filter((i) => i.photo).slice(0, 4)
          return (
            <Pressable
              key={o.id}
              accessibilityRole="button"
              accessibilityLabel={`${title}, ${plural(mine.length, 'photo')}${o.archived ? ', archived' : ''}`}
              onPress={() => router.push(`/life/events/album/${o.id}` as Href)}
              style={{ minHeight: 44, gap: space.s, padding: space.m, borderRadius: radius.media, backgroundColor: p.surface }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink }]}>{title}</Text>
                  <Small>
                    {[isDateKey(o.date) ? longDate(o.date) : '', o.archived ? 'Archived' : '', plural(mine.length, 'photo')].filter(Boolean).join(', ')}
                  </Small>
                </View>
                <Icon name="right" size={18} color={p.muted} />
              </View>
              {strip.length ? (
                <View style={{ flexDirection: 'row', gap: space.s }}>
                  {strip.map((i) => (
                    <View key={i.id} style={{ flex: 1, maxWidth: 80, aspectRatio: 1, borderRadius: radius.media, overflow: 'hidden', backgroundColor: p.fill }}>
                      <Photo uri={i.photo} label={i.name || 'Event photo'} />
                    </View>
                  ))}
                </View>
              ) : null}
            </Pressable>
          )
        })
      ) : (
        <Empty
          icon="image"
          title="No occasions yet"
          text="Each album belongs to an occasion. Add an occasion under projects, then come back to keep its photos. Nothing is filled in for you."
        />
      )}
    </Screen>
  )
}
