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

export function HeaderActions({ quickAdd }: { quickAdd?: boolean }) {
  return (
    <View style={styles.actions}>
      {quickAdd && <HeaderButton icon="plus" label="Quick add" onPress={() => router.push('/add')} />}
      <HeaderButton icon="search" label="Search" onPress={() => router.push('/search')} />
      <HeaderButton icon="user" label="Profile and settings" onPress={() => router.push('/settings')} />
    </View>
  )
}

// Each tab owns a native stack with an iOS large title, matching the prototype's page titles.
export function TabStack({
  title,
  quickAdd,
  titles = {},
}: {
  title: string
  quickAdd?: boolean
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
        headerRight: () => <HeaderActions />,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title, headerRight: () => <HeaderActions quickAdd={quickAdd} /> }}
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
