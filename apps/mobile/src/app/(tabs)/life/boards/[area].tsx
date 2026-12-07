import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { itemsIn } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Chip, Empty, ErrorState, LoadingState, Photo, Screen, Small } from '@/ui'
import { boardAreas, isBoardArea } from './index'

// Photo grid for one board area. Only images you added appear here. The tag filter lists tags you have used.
export default function BoardArea() {
  const p = usePalette()
  const { area } = useLocalSearchParams<{ area?: string }>()
  const { status, reload, items } = useStore()
  const [tag, setTag] = useState('')
  const info = boardAreas.find((a) => a.key === area)
  const title = info?.title ?? 'Board'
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
  if (!isBoardArea(area))
    return (
      <Screen>
        {header}
        <Empty icon="image" title="Board not found" text="Go back to your boards and choose one.">
          <Action secondary onPress={() => router.replace('/life/boards' as Href)}>
            Back to boards
          </Action>
        </Empty>
      </Screen>
    )

  const all = itemsIn(items, 'inspiration')
    .filter((i) => i.status === area)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const tags = [...new Set(all.flatMap((i) => i.tags))].sort((a, b) => a.localeCompare(b))
  const active = tags.includes(tag) ? tag : ''
  const shown = active ? all.filter((i) => i.tags.includes(active)) : all

  return (
    <Screen>
      {header}
      <Action icon="plus" onPress={() => router.push(`/life/boards/edit?area=${area}` as Href)}>
        Add an image
      </Action>
      {tags.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
          <Chip label={`All ${all.length}`} selected={!active} onPress={() => setTag('')} />
          {tags.map((t) => (
            <Chip key={t} label={t} selected={active === t} onPress={() => setTag(active === t ? '' : t)} />
          ))}
        </ScrollView>
      ) : null}
      {shown.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, rowGap: space.l }}>
          {shown.map((i) => {
            const label = i.name || 'Untitled image'
            return (
              <Pressable
                key={i.id}
                accessibilityRole="button"
                accessibilityLabel={`${label}${i.tags.length ? `, tags ${i.tags.join(', ')}` : ''}`}
                onPress={() => router.push(`/life/boards/edit?area=${area}&id=${i.id}` as Href)}
                style={{ width: '47%', flexGrow: 1, maxWidth: '50%' }}
              >
                <View style={{ aspectRatio: 0.85, borderRadius: radius.media, overflow: 'hidden', backgroundColor: p.fill, alignItems: 'center', justifyContent: 'center' }}>
                  {i.photo ? <Photo uri={i.photo} label={label} /> : <Icon name="image" size={32} color={p.muted} />}
                </View>
                <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink, marginTop: 8 }]}>{label}</Text>
                {i.tags.length ? <Small>{i.tags.join(', ')}</Small> : null}
              </Pressable>
            )
          })}
        </View>
      ) : all.length ? (
        <Empty icon="image" title={`Nothing tagged ${active}`} text="Choose All to see every image on this board." />
      ) : (
        <Empty
          icon="image"
          title="No images yet"
          text="Add your own photos or screenshots. Nothing is filled in for you, and nothing is suggested."
        />
      )}
    </Screen>
  )
}
