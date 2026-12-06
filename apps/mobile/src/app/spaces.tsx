import { useState } from 'react'
import { View } from 'react-native'
import { SpaceToggles } from '@/space-toggles'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Body, FormError, PrivacyNote, Screen } from '@/ui'

// L02 Manage spaces. Turning a space off hides it and its reminders; its items are kept.
export default function ManageSpaces() {
  const { profile, updateProfile } = useStore()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  return (
    <Screen>
      <View style={{ gap: space.m }}>
        <Body muted>Choose what appears in Her Space. Turning off a space doesn’t delete anything in it.</Body>
        <SpaceToggles
          spaces={profile.spaces}
          disabled={pending}
          onChange={(spaces) => {
            setPending(true)
            setError('')
            updateProfile((current) => ({ ...current, spaces }))
              .catch((cause) => setError(errorText(cause, 'Couldn’t save your spaces. Try again.')))
              .finally(() => setPending(false))
          }}
        />
        <FormError message={error} />
      </View>
      <PrivacyNote>Everything in Her Space is stored only on this phone.</PrivacyNote>
    </Screen>
  )
}
