import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { occasions, seasons, type Occasion, type Season } from '@/model'
import { unavailable } from '@/outfits'
import { OutfitPreview } from '@/parts'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { gutter, space, type, usePalette } from '@/theme'
import { LinkRow } from '@/kit'
import { Action, Chip, Empty, Screen, Small } from '@/ui'

// W08 Saved outfits
export function OutfitsBody() {
  const p = usePalette()
  const { outfits, garments } = useStore()
  const [occasion, setOccasion] = useState<Occasion | ''>('')
  const [season, setSeason] = useState<Season | ''>('')
  const [readyOnly, setReadyOnly] = useState(false)
  const [archived, setArchived] = useState(false)
  const list = outfits.filter(
    (o) =>
      o.archived === archived &&
      (!occasion || o.occasions.includes(occasion)) &&
      (!season || o.seasons.includes(season)) &&
      (!readyOnly || unavailable(o, garments).length === 0),
  )
  return (
    <>
      <View style={{ gap: space.m }}>
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <Action icon="plus" style={{ flex: 1 }} onPress={() => router.push('/outfit')}>
            Create outfit
          </Action>
          <Action secondary icon="calendar" style={{ flex: 1 }} onPress={() => router.push('/style/outfits/calendar')}>
            Calendar
          </Action>
        </View>
        <LinkRow icon="sparkle" title="What can I wear?" subtitle="Ideas from your own wardrobe" onPress={() => router.push('/style/outfits/suggest')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ gap: space.s, paddingHorizontal: gutter }}>
          <Chip label="Ready to wear" selected={readyOnly} onPress={() => setReadyOnly((v) => !v)} />
          {occasions.map((o) => (
            <Chip key={o} label={o} selected={occasion === o} onPress={() => setOccasion(occasion === o ? '' : o)} />
          ))}
          {seasons.map((s) => (
            <Chip key={s} label={s} selected={season === s} onPress={() => setSeason(season === s ? '' : s)} />
          ))}
          <Chip label="Archived" selected={archived} onPress={() => setArchived((v) => !v)} />
        </ScrollView>
      </View>
      {list.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, rowGap: space.l }}>
          {list.map((o) => {
            const away = unavailable(o, garments)
            return (
              <Pressable
                key={o.id}
                accessibilityRole="button"
                accessibilityLabel={`${o.name}, ${o.items.length} pieces${away.length ? `, ${away.length} not available` : ''}`}
                onPress={() => router.push({ pathname: '/style/outfits/[id]', params: { id: o.id } })}
                style={({ pressed }) => ({ width: '47%', flexGrow: 1, maxWidth: '50%', opacity: pressed ? 0.8 : 1 })}
              >
                <OutfitPreview outfit={o} garments={garments} label="" />
                <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink, marginTop: 8 }]}>
                  {o.name}
                </Text>
                <Small style={away.length ? { color: p.danger } : undefined}>
                  {away.length ? `${away.length} ${away.length === 1 ? 'piece' : 'pieces'} not available` : `${o.items.length} ${o.items.length === 1 ? 'piece' : 'pieces'}`}
                </Small>
              </Pressable>
            )
          })}
        </View>
      ) : (
        <Empty
          icon="layers"
          title={outfits.length ? 'No outfits match' : 'No outfits yet'}
          text={outfits.length ? 'Try other filters.' : 'Put together a look from your wardrobe.'}
        />
      )}
    </>
  )
}

export default function Outfits() {
  const { profile } = useStore()
  if (!profile.spaces.wardrobe) return <SpaceOff title="Outfits" space="Wardrobe" />
  return (
    <Screen>
      <OutfitsBody />
    </Screen>
  )
}
