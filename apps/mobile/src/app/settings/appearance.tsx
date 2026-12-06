import { useState } from 'react'
import { appearances, type Appearance } from '@/model'
import { errorText, useStore } from '@/store'
import { Choices, FormError, Screen, Small } from '@/ui'

// Z03 Appearance and accessibility
export default function AppearanceSettings() {
  const { profile, updateProfile } = useStore()
  const [error, setError] = useState('')
  return (
    <Screen>
      <Choices
        label="Theme"
        options={appearances}
        labels={{ system: 'Match my phone', light: 'Light', dark: 'Dark' }}
        value={profile.appearance}
        onChange={(appearance: Appearance) => void updateProfile((c) => ({ ...c, appearance })).catch((cause) => setError(errorText(cause)))}
      />
      <FormError message={error} />
      <Small>Text size follows your phone’s text size setting. VoiceOver, Bold Text and Reduce Motion are respected too.</Small>
    </Screen>
  )
}
