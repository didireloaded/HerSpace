import { router } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon, type IconName } from '@/icons'
import { radius, space, toneColors, type, usePalette, type Tone } from '@/theme'
import { Body, Screen } from '@/ui'

const options: { title: string; subtitle: string; icon: IconName; tone: Tone }[] = [
  { title: 'Beauty and hair', subtitle: 'Local services', icon: 'scissors', tone: 'sage' },
  { title: 'Events', subtitle: 'Things to do nearby', icon: 'calendar', tone: 'stone' },
  { title: 'Pre-loved fashion', subtitle: 'Resale and swaps', icon: 'bag', tone: 'blue' },
  { title: 'Professional network', subtitle: 'Mentoring and opportunities', icon: 'people', tone: 'lilac' },
]

export default function Explore() {
  const p = usePalette()
  return (
    <Screen>
      <Body muted>Services and opportunities near you. Live listings aren’t connected yet.</Body>
      <View style={styles.grid}>
        {options.map((option) => {
          const c = toneColors(p, option.tone)
          return (
            <Pressable
              key={option.title}
              accessibilityRole="button"
              accessibilityLabel={`${option.title}, ${option.subtitle}. Not available yet`}
              onPress={() =>
                router.push({ pathname: '/release', params: { title: option.title, icon: option.icon } })
              }
              style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.8 : 1 }]}
            >
              <View style={[styles.media, { backgroundColor: c.bg }]}>
                <Icon name={option.icon} size={38} color={c.fg} />
              </View>
              <Text style={[type.rowTitle, { color: p.ink, marginTop: space.s }]}>{option.title}</Text>
              <Text style={[type.small, { color: p.muted }]}>{option.subtitle}</Text>
            </Pressable>
          )
        })}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, rowGap: space.xl },
  tile: { width: '47%', flexGrow: 1, maxWidth: '50%' },
  media: { aspectRatio: 1.65, borderRadius: radius.media, alignItems: 'center', justifyContent: 'center' },
})
