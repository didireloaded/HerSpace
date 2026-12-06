import { router, Stack } from 'expo-router'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import { Icon, type IconName } from './icons'
import { usePalette } from './theme'

function HeaderButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.5 }]}
    >
      <Icon name={icon} color={p.accent} />
    </Pressable>
  )
}

// Quick add and search on every tab; notifications only on Today. Settings live in the More tab.
export function HeaderActions({ bell }: { bell?: boolean }) {
  return (
    <View style={styles.actions}>
      <HeaderButton icon="plus" label="Quick add" onPress={() => router.push('/add')} />
      <HeaderButton icon="search" label="Search" onPress={() => router.push('/search')} />
      {bell && <HeaderButton icon="bell" label="Notifications" onPress={() => router.push('/today/inbox')} />}
    </View>
  )
}

// Each tab owns a native stack with an iOS large title, matching the prototype's page titles.
export function TabStack({
  title,
  bell,
  titles = {},
}: {
  title: string
  bell?: boolean
  titles?: Record<string, string>
}) {
  const p = usePalette()
  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: Platform.OS === 'ios',
        headerLargeTitleShadowVisible: false,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: p.canvas },
        headerTintColor: p.accent,
        headerTitleStyle: { color: p.ink },
        headerLargeTitleStyle: { color: p.ink },
        contentStyle: { backgroundColor: p.canvas },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title, headerRight: () => <HeaderActions bell={bell} /> }}
      />
      {Object.entries(titles).map(([name, screenTitle]) => (
        <Stack.Screen key={name} name={name} options={{ title: screenTitle }} />
      ))}
    </Stack>
  )
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', marginRight: -8 },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
})
