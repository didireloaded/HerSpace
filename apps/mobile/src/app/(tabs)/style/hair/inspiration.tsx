import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Empty, Photo, Screen, Small } from '@/ui'

// B11 Hairstyle inspiration: your own photos and links you saved.
export default function Inspiration() {
  const p = usePalette()
  const { hairStyles, hairLogs, profile } = useStore()
  if (!profile.spaces.hair) return <SpaceOff title="Hairstyle inspiration" space="Hair" />
  return (
    <Screen>
      <Action icon="plus" onPress={() => router.push('/hair-style')}>
        Save a style
      </Action>
      {hairStyles.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, rowGap: space.l }}>
          {hairStyles.map((s) => {
            const times = hairLogs.filter((l) => l.styleId === s.id).length
            return (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={`${s.name}${times ? `, worn ${times} times` : ''}`}
                onPress={() => router.push({ pathname: '/hair-style', params: { id: s.id } })}
                style={{ width: '47%', flexGrow: 1, maxWidth: '50%' }}
              >
                <View style={{ aspectRatio: 0.85, borderRadius: radius.media, overflow: 'hidden', backgroundColor: p.fill, alignItems: 'center', justifyContent: 'center' }}>
                  {s.photo ? <Photo uri={s.photo} /> : <Icon name={s.link ? 'link' : 'image'} size={32} color={p.muted} />}
                </View>
                <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink, marginTop: 8 }]}>{s.name}</Text>
                <Small>{times ? `Worn ${times} ${times === 1 ? 'time' : 'times'}` : 'Not tried yet'}</Small>
              </Pressable>
            )
          })}
        </View>
      ) : (
        <Empty icon="image" title="No saved styles" text="Save styles from your own photos, or a link to a picture you’re allowed to use." />
      )}
    </Screen>
  )
}
