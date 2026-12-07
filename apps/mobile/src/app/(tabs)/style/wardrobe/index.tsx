import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { GarmentGrid, GarmentTile } from '@/parts'
import { SpaceOff } from '@/space-off'
import { errorText, useStore } from '@/store'
import { gutter, space } from '@/theme'
import { Action, Chip, Empty, FormError, Screen, SearchField, Small, TextAction } from '@/ui'
import { activeFilterCount, applyFilters } from '@/wardrobe'
import { noFilters } from '@/model'

const PAGE = 40

// W01 Wardrobe
export function WardrobeBody() {
  const { garments, profile, updateProfile } = useStore()
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [error, setError] = useState('')
  const q = query.trim().toLowerCase()
  const filters = profile.filters
  const active = activeFilterCount(filters)
  const matches = applyFilters(garments, filters).filter((item) =>
    `${item.name} ${item.color} ${item.category} ${item.notes}`.toLowerCase().includes(q),
  )
  return (
    <>
      {garments.length === 0 ? (
        <Empty
          icon="shirt"
          title="Your wardrobe is empty"
          text="Add the clothes and accessories you own, with a photo if you like. Then build outfits from them."
        >
          <Action icon="plus" onPress={() => router.push('/garment-add')}>
            Add item
          </Action>
        </Empty>
      ) : (
        <>
          <View style={{ gap: space.m }}>
            <SearchField value={query} onChangeText={setQuery} placeholder="Search wardrobe" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -gutter }}
              contentContainerStyle={{ gap: space.s, paddingHorizontal: gutter }}
            >
              <Chip label={active ? `Filters (${active})` : 'Filters'} selected={active > 0} onPress={() => router.push('/filters')} />
              <Chip label="Wear history" selected={false} onPress={() => router.push('/style/wardrobe/insights')} />
              <Chip label="Laundry and lending" selected={false} onPress={() => router.push('/style/wardrobe/availability')} />
              <Chip label="Wishlist" selected={false} onPress={() => router.push('/style/wishlist')} />
              <Chip label="Capsules" selected={false} onPress={() => router.push('/style/capsules' as Href)} />
              <Chip label="My colours" selected={false} onPress={() => router.push('/style/palette' as Href)} />
              <Chip label="Measurements" selected={false} onPress={() => router.push('/style/measurements' as Href)} />
              <Chip label="Sizes by brand" selected={false} onPress={() => router.push('/style/sizes' as Href)} />
            </ScrollView>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Small>{`${matches.length} ${matches.length === 1 ? 'item' : 'items'}${active ? ' match your filters' : ''}`}</Small>
              <Action icon="plus" onPress={() => router.push('/garment-add')}>
                Add item
              </Action>
            </View>
            {active > 0 && (
              <TextAction
                icon="x"
                onPress={() => void updateProfile((c) => ({ ...c, filters: noFilters })).catch((cause) => setError(errorText(cause)))}
              >
                Clear filters
              </TextAction>
            )}
            <FormError message={error} />
          </View>
          {matches.length ? (
            <>
              <GarmentGrid>
                {matches.slice(0, shown).map((item) => (
                  <GarmentTile key={item.id} item={item} onPress={() => router.push({ pathname: '/style/wardrobe/[id]', params: { id: item.id } })} />
                ))}
              </GarmentGrid>
              {matches.length > shown && (
                <Action secondary onPress={() => setShown((n) => n + PAGE)}>
                  {`Show more (${matches.length - shown} left)`}
                </Action>
              )}
            </>
          ) : (
            <Empty icon="shirt" title="No matching items" text="Try a different search, or change your filters." />
          )}
        </>
      )}
    </>
  )
}

export default function Wardrobe() {
  const { profile } = useStore()
  if (!profile.spaces.wardrobe) return <SpaceOff title="Wardrobe" space="Wardrobe" />
  return (
    <Screen>
      <WardrobeBody />
    </Screen>
  )
}
