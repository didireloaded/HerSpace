import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { progressAreas, shortDate, type ProgressArea } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { gutter, radius, space, usePalette } from '@/theme'
import { Action, Chip, Empty, Photo, PrivacyNote, Screen, Small } from '@/ui'

// B07 Progress gallery. Private photos by date. No scoring or analysis of any kind.
export default function ProgressGallery() {
  const p = usePalette()
  const { progress, profile } = useStore()
  const [area, setArea] = useState<ProgressArea | ''>('')
  if (!profile.spaces.routines) return <SpaceOff title="Progress gallery" space="Beauty" />
  const list = progress.filter((x) => !area || x.area === area).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Screen>
      <Action icon="camera" onPress={() => router.push('/progress-photo')}>
        Add photo
      </Action>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ gap: space.s, paddingHorizontal: gutter }}>
        <Chip label="All" selected={!area} onPress={() => setArea('')} />
        {progressAreas.map((a) => (
          <Chip key={a} label={a} selected={area === a} onPress={() => setArea(a)} />
        ))}
      </ScrollView>
      {list.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {list.map((x) => (
            <Pressable
              key={x.id}
              accessibilityRole="button"
              accessibilityLabel={`${x.area} photo, ${shortDate(x.date)}${x.note ? `, ${x.note}` : ''}`}
              onPress={() => router.push({ pathname: '/progress-photo', params: { id: x.id } })}
              style={{ width: '31.5%' }}
            >
              <View style={{ aspectRatio: 0.8, borderRadius: radius.field, overflow: 'hidden', backgroundColor: p.fill }}>
                {x.photo ? <Photo uri={x.photo} /> : null}
              </View>
              <Small>{shortDate(x.date)}</Small>
            </Pressable>
          ))}
        </View>
      ) : (
        <Empty icon="image" title={area ? `No ${area.toLowerCase()} photos` : 'No photos yet'} text="Take photos over time to see changes for yourself. They’re only for you." />
      )}
      <PrivacyNote>Private to you and stored on this phone.</PrivacyNote>
    </Screen>
  )
}
