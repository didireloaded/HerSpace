import { Redirect } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { useStore } from '@/store'
import { usePalette } from '@/theme'
import { ErrorState } from '@/ui'

export default function Index() {
  const { status, profile, reload } = useStore()
  const p = usePalette()
  if (status.state === 'loading')
    return (
      <View accessibilityLabel="Loading your space" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: p.canvas }}>
        <ActivityIndicator color={p.accent} />
      </View>
    )
  if (status.state === 'error')
    return (
      <View style={{ flex: 1, padding: 24, justifyContent: 'center', backgroundColor: p.canvas }}>
        <ErrorState message="Your space couldn’t be loaded." onRetry={reload} />
      </View>
    )
  return <Redirect href={profile.onboarded ? '/today' : '/welcome'} />
}
