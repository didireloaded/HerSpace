import { router, Stack } from 'expo-router'
import { Screen, Empty, Action } from './ui'

// Shown when someone reaches a screen whose space they turned off in Manage spaces.
export function SpaceOff({ title, space }: { title: string; space: string }) {
  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <Empty
        icon="settings"
        title={`${space} is turned off`}
        text="Your items are still saved. Turn this space back on to see them here."
      >
        <Action secondary onPress={() => router.push('/spaces')}>
          Manage spaces
        </Action>
      </Empty>
    </Screen>
  )
}
