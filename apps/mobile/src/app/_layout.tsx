import { router, Stack, type ErrorBoundaryProps } from 'expo-router'
import { SQLiteProvider } from 'expo-sqlite'
import { StatusBar } from 'expo-status-bar'
import { Suspense } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AccountProvider } from '@/account'
import { DATABASE_NAME, openDatabase } from '@/db'
import { LockGate } from '@/lock'
import { StoreProvider } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Toast } from '@/ui'

function Loading() {
  const p = usePalette()
  return (
    <View
      accessibilityLabel="Opening Her Space"
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: p.canvas }}
    >
      <ActivityIndicator color={p.accent} />
    </View>
  )
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const p = usePalette()
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: space.xxl, gap: space.m, backgroundColor: p.canvas }}>
      <Text accessibilityRole="header" style={[type.greeting, { color: p.ink }]}>
        Her Space couldn’t open
      </Text>
      <Text style={[type.body, { color: p.muted }]}>
        Your notes are stored on this phone and haven’t been changed. Try again, and if this keeps
        happening, restart the app.
      </Text>
      <Text style={[type.small, { color: p.muted }]}>{error.message}</Text>
      <Action onPress={() => void retry()}>Try again</Action>
    </View>
  )
}

const sheets: Record<string, string> = {
  add: 'Quick add',
  search: 'Search Her Space',
  spaces: 'Manage spaces',
  record: 'Voice note',
  period: 'Period',
  'garment-add': 'Add clothing',
  'garment-review': 'Review photo',
  availability: 'Availability',
  filters: 'Filters',
  'outfit-plan': 'Plan a look',
  wish: 'Wishlist item',
  routine: 'Routine',
  product: 'Product',
  'progress-photo': 'Progress photo',
  'hair-log': 'Hair activity',
  'hair-style': 'Hairstyle',
}

export default function RootLayout() {
  const p = usePalette()
  const sheet = {
    presentation: 'modal' as const,
    headerShadowVisible: false,
    // Transparent so the wash runs unbroken behind the title; Screen and FormSheet inset below it.
    headerTransparent: true,
    headerTintColor: p.accent,
    headerTitleStyle: { color: p.ink },
    contentStyle: { backgroundColor: p.canvas },
    headerLeft: () => (
      <Pressable
        accessibilityRole="button"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))}
        hitSlop={8}
        style={{ minHeight: 44, justifyContent: 'center' }}
      >
        <Text style={{ color: p.accent, fontSize: 17 }}>Cancel</Text>
      </Pressable>
    ),
  }
  const page = { headerShown: false, presentation: 'card' as const }
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Suspense fallback={<Loading />}>
          <SQLiteProvider databaseName={DATABASE_NAME} onInit={openDatabase} useSuspense>
            <StoreProvider>
              <AccountProvider>
                <StatusBar style="dark" />
                <LockGate>
                  <Stack screenOptions={sheet}>
                    <Stack.Screen name="index" options={page} />
                    <Stack.Screen name="(tabs)" options={page} />
                    <Stack.Screen name="welcome" options={page} />
                    <Stack.Screen name="onboarding" options={{ ...page, gestureEnabled: false }} />
                    <Stack.Screen name="settings" options={page} />
                    <Stack.Screen name="outfit" options={{ presentation: 'fullScreenModal' }} />
                    <Stack.Screen name="task" options={{ presentation: 'fullScreenModal', headerShown: false }} />
                    <Stack.Screen name="mood" options={{ presentation: 'fullScreenModal', headerShown: false }} />
                    {Object.entries(sheets).map(([name, title]) => (
                      <Stack.Screen key={name} name={name} options={{ title }} />
                    ))}
                  </Stack>
                </LockGate>
                <Toast />
              </AccountProvider>
            </StoreProvider>
          </SQLiteProvider>
        </Suspense>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
