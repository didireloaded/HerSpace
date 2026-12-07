import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { brandIsEmpty, brandTypes, parseBrand, type BrandType } from '@/features/brand'
import { StatusChip } from '@/kit'
import { docsIn } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, ErrorState, LoadingState, MediaBox, Photo, PrivacyNote, Screen, SectionHead, Small } from '@/ui'

// BIZ-11 Brand asset organiser. Shows what she typed and the images she saved. Nothing is generated, uploaded or shared.
export default function Brand() {
  const p = usePalette()
  const { status, reload, docs, profile } = useStore()
  const [filter, setFilter] = useState<BrandType | 'All'>('All')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Brand' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Brand' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const brand = parseBrand(profile.extras['brand'])
  const assets = docsIn(docs, 'brand')
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const shown = filter === 'All' ? assets : assets.filter((a) => a.type === filter)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Brand' }} />

      {brandIsEmpty(brand) ? (
        <View style={{ gap: space.s }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No brand details yet</Text>
          <Small>Add your brand name, colours, fonts and tone of voice. Nothing is filled in for you.</Small>
        </View>
      ) : (
        <View style={{ gap: space.l }}>
          <View style={{ gap: space.xs }}>
            <Text style={[type.cardTitle, { color: p.ink }]}>{brand.name || 'Unnamed brand'}</Text>
            {brand.tagline ? <Text style={[type.body, { color: p.muted }]}>{brand.tagline}</Text> : null}
          </View>
          <View style={{ gap: space.s }}>
            <Text style={[type.small, { color: p.muted }]}>Colours</Text>
            {brand.colours.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m }}>
                {brand.colours.map((c, i) => (
                  <View key={`${c}-${i}`} style={{ gap: space.xs, alignItems: 'center' }} accessible accessibilityLabel={`Colour ${i + 1}, ${c}`}>
                    <View style={{ width: 56, height: 56, borderRadius: radius.media, backgroundColor: c, borderWidth: 1, borderColor: p.line }} />
                    <Text style={[type.small, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{c}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Small>No colours added.</Small>
            )}
          </View>
          <View style={{ gap: space.xs }}>
            <Text style={[type.small, { color: p.muted }]}>Fonts</Text>
            <Text style={[type.body, { color: p.ink }]}>{brand.fonts || 'None added'}</Text>
          </View>
          <View style={{ gap: space.xs }}>
            <Text style={[type.small, { color: p.muted }]}>Tone of voice</Text>
            <Text style={[type.body, { color: p.ink }]}>{brand.voice || 'None added'}</Text>
          </View>
        </View>
      )}

      <Action secondary icon="edit" onPress={() => router.push('/life/business/brand/details' as Href)}>
        {brandIsEmpty(brand) ? 'Add brand details' : 'Edit brand details'}
      </Action>

      <SectionHead title="Assets" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        <StatusChip label="All" count={assets.length} selected={filter === 'All'} onPress={() => setFilter('All')} />
        {brandTypes.map((t) => (
          <StatusChip key={t} label={t} count={assets.filter((a) => a.type === t).length} selected={filter === t} onPress={() => setFilter(t)} />
        ))}
      </View>

      <Action icon="plus" onPress={() => router.push('/life/business/brand/edit' as Href)}>
        Add asset
      </Action>

      {shown.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m }}>
          {shown.map((a) => (
            <Pressable
              key={a.id}
              accessibilityRole="button"
              accessibilityLabel={`${a.title || 'Untitled asset'}, ${a.type || 'no type'}. Edit`}
              onPress={() => router.push(`/life/business/brand/edit?id=${a.id}` as Href)}
              style={{ width: '47%', gap: space.xs, minHeight: 44 }}
            >
              <MediaBox ratio={1} tone="stone">
                {a.file ? <Photo uri={a.file} label={a.title} /> : <Small>No image</Small>}
              </MediaBox>
              <Text style={[type.rowTitle, { color: p.ink }]} numberOfLines={1}>
                {a.title || 'Untitled asset'}
              </Text>
              <Small>{a.type || 'No type'}</Small>
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{assets.length ? `No ${filter} assets` : 'No assets yet'}</Text>
          <Small>
            {assets.length
              ? 'Pick another type or add one.'
              : 'Add logos, product photos, patterns and templates from your photos or camera. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
      <PrivacyNote>Images stay on this phone. Nothing is uploaded or shared.</PrivacyNote>
    </Screen>
  )
}
