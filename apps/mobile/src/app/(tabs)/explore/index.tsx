import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { Icon, type IconName } from '@/icons'
import { Card, TabScreen } from '@/kit'
import { RootHeader } from '@/nav'
import { space, type, usePalette } from '@/theme'

// Live listings aren't connected, so each tile opens the honest "not available yet" screen.
const options: { title: string; icon: IconName }[] = [
  { title: 'Beauty and hair', icon: 'scissors' },
  { title: 'Events', icon: 'calendar' },
  { title: 'Pre-loved fashion', icon: 'bag' },
  { title: 'Professional network', icon: 'people' },
]

export default function Explore() {
  const p = usePalette()
  return (
    <TabScreen header={<RootHeader title="Explore" />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.m }}>
        {options.map((option) => (
          <Pressable
            key={option.title}
            accessibilityRole="button"
            accessibilityLabel={`${option.title}. Coming soon`}
            onPress={() => router.push({ pathname: '/release', params: { title: option.title, icon: option.icon } })}
            style={({ pressed }) => ({
              width: '47%',
              flexGrow: 1,
              minHeight: 132,
              borderRadius: 24,
              padding: space.l,
              justifyContent: 'space-between',
              backgroundColor: pressed ? p.fill : p.surface,
            })}
          >
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={option.icon} size={24} color={p.accent} />
            </View>
            <View style={{ gap: 2 }}>
              <Text style={[type.rowTitle, { color: p.ink }]}>{option.title}</Text>
              <Text style={[type.small, { color: p.muted, fontSize: 13 }]}>Coming soon</Text>
            </View>
          </Pressable>
        ))}
      </View>
      <Card
        label="Connect. Coming soon"
        onPress={() => router.push('/explore/connect')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 72 }}
      >
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="link" size={20} color={p.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>Connect</Text>
          <Text style={[type.small, { color: p.muted, fontSize: 13 }]}>Coming soon</Text>
        </View>
        <Icon name="right" size={18} color={p.muted} />
      </Card>
    </TabScreen>
  )
}
