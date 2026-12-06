import { router } from 'expo-router'
import { Action, Screen, StateView } from '@/ui'

// Z12 Deletion status
export default function Deleted() {
  return (
    <Screen>
      <StateView icon="check" title="Your data is erased" text="Her Space on this phone is empty again. Reminders were cancelled and your photos and voice notes were removed." />
      <Action onPress={() => router.replace('/welcome')}>Return to welcome</Action>
    </Screen>
  )
}
