import { router } from 'expo-router'
import { View } from 'react-native'
import type { Alerts } from './model'
import { remindersSupported } from './reminders'
import { useStore } from './store'
import { Small, TextAction } from './ui'

// Says plainly when a reminder won't reach the lock screen, and where to change that.
export function ReminderHint({ category }: { category: keyof Omit<Alerts, 'quietStart' | 'quietEnd'> }) {
  const { profile } = useStore()
  if (!remindersSupported) return <Small>Reminders work in the phone app. This preview can’t send them.</Small>
  if (profile.alerts[category]) return <Small>You’ll get a notification on this phone. Quiet hours are respected.</Small>
  return (
    <View>
      <Small>These reminders are turned off, so this one is saved but won’t notify you.</Small>
      <TextAction onPress={() => router.push('/settings/notifications')}>Notification settings</TextAction>
    </View>
  )
}
