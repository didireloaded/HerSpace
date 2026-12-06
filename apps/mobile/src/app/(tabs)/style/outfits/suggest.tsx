import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { occasions, seasonOf, todayKey, type Occasion } from '@/model'
import { suggest } from '@/outfits'
import { OutfitPreview } from '@/parts'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Choices, Empty, Notice, Screen, Small } from '@/ui'

// W11 What can I wear? A ranking you can read: each point comes from a rule listed on the card.
export default function Suggest() {
  const p = usePalette()
  const { outfits, garments, wears, profile } = useStore()
  const [occasion, setOccasion] = useState<Occasion | ''>('')
  if (!profile.spaces.wardrobe) return <SpaceOff title="What can I wear?" space="Wardrobe" />
  const today = todayKey()
  const results = suggest(outfits, garments, wears, { day: today, occasion, hemisphere: profile.hemisphere })
  const ready = results.filter((r) => !r.blocked.length).slice(0, 5)
  return (
    <Screen>
      <Choices label="What’s the occasion?" optional options={occasions} value={occasion} onChange={(o) => setOccasion(o === occasion ? '' : o)} />
      <Small>{`Ranked by occasion, season (${seasonOf(today, profile.hemisphere).toLowerCase()} where you are), what’s available, favourites and what you haven’t worn this week.`}</Small>
      <Notice icon="sun" title="Weather isn’t connected">
        Suggestions don’t use the forecast yet.
      </Notice>
      {ready.length ? (
        <View style={{ gap: space.l }}>
          {ready.map((r, i) => (
            <Pressable
              key={r.outfit.id}
              accessibilityRole="button"
              accessibilityLabel={`Suggestion ${i + 1}: ${r.outfit.name}. ${r.reasons.join('. ')}`}
              onPress={() => router.push({ pathname: '/style/outfits/[id]', params: { id: r.outfit.id } })}
              style={({ pressed }) => ({ flexDirection: 'row', gap: space.m, padding: space.m, borderRadius: radius.control, borderWidth: 1, borderColor: p.line, backgroundColor: pressed ? p.fill : p.surface })}
            >
              <View style={{ width: 96 }}>
                <OutfitPreview outfit={r.outfit} garments={garments} label="" />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[type.rowTitle, { color: p.ink }]}>{r.outfit.name}</Text>
                {r.reasons.map((reason) => (
                  <Small key={reason}>{reason}</Small>
                ))}
              </View>
            </Pressable>
          ))}
        </View>
      ) : (
        <Empty
          icon="layers"
          title={outfits.length ? 'Nothing ready to wear' : 'No outfits yet'}
          text={outfits.length ? 'Every saved outfit has a piece in the laundry, lent out or archived.' : 'Save a few outfits and suggestions will appear here.'}
        >
          <Action secondary onPress={() => router.push('/outfit')}>
            Create outfit
          </Action>
        </Empty>
      )}
    </Screen>
  )
}
