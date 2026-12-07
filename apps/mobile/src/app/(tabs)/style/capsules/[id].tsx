import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { categories } from '@/model'
import { GarmentGrid, GarmentTile } from '@/parts'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Body, EmptyLine, ErrorState, LoadingState, NotFoundState, Screen, SectionHead, Small } from '@/ui'
import { CAPSULE, capsuleGarments, pieces } from './index'

// STYLE-02 Capsule detail. Shows her chosen pieces by category with exact counts. It never scores the capsule or suggests additions.
export default function CapsuleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { status, reload, items, garments, outfits } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Capsule' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Capsule' }} />
        <LoadingState rows={3} />
      </Screen>
    )
  const capsule = items.find((i) => i.id === id && i.collection === CAPSULE)
  if (!capsule)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Capsule' }} />
        <NotFoundState what="capsule" onBack={goBack} />
      </Screen>
    )

  const own = capsuleGarments(capsule, garments)
  const ids = new Set(own.map((g) => g.id))
  const usable = outfits.filter((o) => o.items.length > 0 && o.items.every((x) => ids.has(x))).length

  return (
    <Screen>
      <Stack.Screen options={{ title: capsule.name || 'Capsule' }} />
      <View style={{ gap: space.xs }}>
        {capsule.notes.trim() ? <Body>{capsule.notes.trim()}</Body> : null}
        <Small>{pieces(own.length)}</Small>
        <Small>
          {`${usable} of your ${outfits.length} saved ${outfits.length === 1 ? 'outfit uses' : 'outfits use'} only pieces from this capsule.`}
        </Small>
      </View>
      <Action secondary icon="edit" onPress={() => router.push(`/style/capsules/edit?id=${capsule.id}` as Href)}>
        Edit capsule
      </Action>
      {own.length === 0 ? (
        <EmptyLine>No pieces in this capsule. Edit it to pick from your wardrobe.</EmptyLine>
      ) : (
        categories.map((c) => {
          const group = own.filter((g) => g.category === c)
          if (!group.length) return null
          return (
            <View key={c} style={{ gap: space.s }}>
              <SectionHead title={`${c} (${group.length})`} />
              <GarmentGrid>
                {group.map((g) => (
                  <GarmentTile key={g.id} item={g} onPress={() => router.push({ pathname: '/style/wardrobe/[id]', params: { id: g.id } })} />
                ))}
              </GarmentGrid>
            </View>
          )
        })
      )}
    </Screen>
  )
}
