import { router, Stack } from 'expo-router'
import { View } from 'react-native'
import { CircleButton, Title } from './kit'
import { usePalette } from './theme'

// Standard header for a tab's main screen: large title on the left, round search and add on the right.
export function RootHeader({ title, onAdd }: { title: string; onAdd?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Title>{title}</Title>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <CircleButton icon="search" label="Search" onPress={() => router.push('/search')} />
        <CircleButton icon="plus" label={`Add to ${title}`} filled onPress={onAdd ?? (() => router.push('/add'))} />
      </View>
    </View>
  )
}

// Each tab owns a native stack. The main screen draws its own header over the canvas;
// pushed screens keep the native header (system Back, swipe back) but transparent, so the wash runs
// unbroken behind it. Screen's scroll view insets itself below the bar.
// `bare` screens draw their own header (like the tab's main screen) instead of the native one.
export function TabStack({ titles = {}, bare = [] }: { title?: string; titles?: Record<string, string>; bare?: string[] }) {
  const p = usePalette()
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTransparent: true,
        headerTintColor: p.accent,
        headerTitleStyle: { color: p.ink },
        contentStyle: { backgroundColor: p.canvas },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      {bare.map((name) => (
        <Stack.Screen key={name} name={name} options={{ headerShown: false }} />
      ))}
      {Object.entries(titles).map(([name, screenTitle]) => (
        <Stack.Screen key={name} name={name} options={{ title: screenTitle }} />
      ))}
    </Stack>
  )
}
