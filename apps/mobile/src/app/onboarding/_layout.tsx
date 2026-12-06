import { Stack } from 'expo-router'
import { OnboardingProvider } from '@/onboarding'
import { usePalette } from '@/theme'

export default function OnboardingLayout() {
  const p = usePalette()
  return (
    <OnboardingProvider>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.accent,
          headerTitleStyle: { color: p.ink },
          contentStyle: { backgroundColor: p.canvas },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="profile" options={{ title: 'About you' }} />
        <Stack.Screen name="spaces" options={{ title: 'Your spaces' }} />
        <Stack.Screen name="goals" options={{ title: 'What matters to you' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
        <Stack.Screen name="home" options={{ title: 'Your Today' }} />
        <Stack.Screen name="complete" options={{ title: 'Ready', headerBackVisible: false, gestureEnabled: false }} />
      </Stack>
    </OnboardingProvider>
  )
}
