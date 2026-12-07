import { Tabs } from 'expo-router'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { Icon, type IconName } from '@/icons'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { NavPill } from '@/kit'
import { Action } from '@/ui'

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'today', title: 'Today', icon: 'home' },
  { name: 'tasks', title: 'Tasks', icon: 'tasks' },
  { name: 'life', title: 'My Life', icon: 'heart' },
  { name: 'style', title: 'Style', icon: 'shirt' },
  { name: 'explore', title: 'Explore', icon: 'compass' },
]

export default function TabsLayout() {
  const p = usePalette()
  const { status, reload } = useStore()

  if (status.state === 'loading')
    return (
      <View accessibilityLabel="Loading your space" style={[styles.center, { backgroundColor: p.canvas }]}>
        <ActivityIndicator color={p.accent} />
      </View>
    )

  if (status.state === 'error')
    return (
      <View style={[styles.center, { backgroundColor: p.canvas, padding: space.xxl, gap: space.m, alignItems: 'stretch' }]}>
        <Text accessibilityRole="header" style={[type.greeting, { color: p.ink }]}>
          Couldn’t load your space
        </Text>
        <Text style={[type.body, { color: p.muted }]}>
          Nothing was deleted. Try loading it again.
        </Text>
        <Action onPress={reload}>Try again</Action>
      </View>
    )

  return (
    <Tabs
      tabBar={(props) => <NavPill {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.accent,
        tabBarInactiveTintColor: p.muted,
        tabBarStyle: {
          backgroundColor: p.surface,
          borderTopColor: p.line,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, focused }) => (
              <Icon name={tab.icon} color={String(color)} size={23} strokeWidth={focused ? 2 : 1.65} />
            ),
          }}
        />
      ))}
    </Tabs>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
