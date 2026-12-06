import { Stack, useLocalSearchParams } from 'expo-router'
import type { IconName } from '@/icons'
import { Empty, Screen } from '@/ui'

const allowed: IconName[] = ['scissors', 'calendar', 'bag', 'people']

export default function Release() {
  const params = useLocalSearchParams<{ title?: string; icon?: string }>()
  const icon = allowed.find((name) => name === params.icon) ?? 'compass'
  return (
    <Screen>
      <Stack.Screen options={{ title: params.title || 'Explore' }} />
      <Empty
        icon={icon}
        title="Not available yet"
        text="Live listings for this category aren’t connected. Nothing can be booked or bought here yet."
      />
    </Screen>
  )
}
