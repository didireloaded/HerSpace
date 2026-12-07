import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { isDateKey, itemsIn, longDate, plural } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Empty, ErrorState, LoadingState, PrivacyNote, Photo, Screen, Small } from '@/ui'

// EVENT-14 photo grid for one occasion, in the order you added the photos. Private, no sharing, no face recognition or automatic tagging.
export default function AlbumOccasion() {
  const p = usePalette()
  const { occasion } = useLocalSearchParams<{ occasion?: string }>()
  const { status, reload, projects, items } = useStore()
  const occ = projects.find((x) => x.id === occasion && x.kind === 'occasion')
  const title = occ?.title || 'Album'
  const header = <Stack.Screen options={{ title }} />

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
        <LoadingState rows={4} />
      </Screen>
    )
  if (!occ)
    return (
      <Screen>
        {header}
        <Empty icon="image" title="Occasion not found" text="Go back to your albums and choose one.">
          <Action secondary onPress={() => router.replace('/life/events/album' as Href)}>
            Back to albums
          </Action>
        </Empty>
      </Screen>
    )

  const shown = itemsIn(items, 'event-photo')
    .filter((i) => i.refId === occ.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  return (
    <Screen>
      {header}
      <View style={{ gap: space.xs }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>{plural(shown.length, 'photo')}</Text>
        {isDateKey(occ.date) ? <Small>{longDate(occ.date)}</Small> : null}
      </View>
      <PrivacyNote>Private to you and stored on this phone. There is no sharing here.</PrivacyNote>
      <Action icon="plus" onPress={() => router.push(`/life/events/album/edit?occasion=${occ.id}` as Href)}>
        Add a photo
      </Action>
      {shown.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, rowGap: space.l }}>
          {shown.map((i) => {
            const label = i.name || 'Untitled photo'
            const people = i.fields.people
            return (
              <Pressable
                key={i.id}
                accessibilityRole="button"
                accessibilityLabel={`${label}${people ? `, with ${people}` : ''}`}
                onPress={() => router.push(`/life/events/album/edit?occasion=${occ.id}&id=${i.id}` as Href)}
                style={{ width: '47%', flexGrow: 1, maxWidth: '50%' }}
              >
                <View style={{ aspectRatio: 1, borderRadius: radius.media, overflow: 'hidden', backgroundColor: p.fill, alignItems: 'center', justifyContent: 'center' }}>
                  {i.photo ? <Photo uri={i.photo} label={label} /> : <Icon name="image" size={32} color={p.muted} />}
                </View>
                <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink, marginTop: 8 }]}>{label}</Text>
                {people ? <Small>{people}</Small> : null}
              </Pressable>
            )
          })}
        </View>
      ) : (
        <Empty
          icon="image"
          title="No photos yet"
          text="Add photos from this event, from your library or the camera. Nothing is filled in for you."
        />
      )}
    </Screen>
  )
}
