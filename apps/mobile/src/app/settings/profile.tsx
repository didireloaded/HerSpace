import { useState } from 'react'
import { errorText, useStore } from '@/store'
import { Action, Choices, Field, FormError, Input, Screen, Small, SwitchField } from '@/ui'

function validZone(zone: string) {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

// Z02 Account profile
export default function ProfileSettings() {
  const { profile, updateProfile, notify } = useStore()
  const [name, setName] = useState(profile.name)
  const [zone, setZone] = useState(profile.timeZone)
  const [hemisphere, setHemisphere] = useState(profile.hemisphere)
  const [adult, setAdult] = useState(profile.adult)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const changed = name.trim() !== profile.name || zone.trim() !== profile.timeZone || hemisphere !== profile.hemisphere || adult !== profile.adult
  return (
    <Screen>
      <Field label="First name" optional>
        <Input value={name} onChangeText={setName} maxLength={40} autoCapitalize="words" textContentType="givenName" />
      </Field>
      <Field label="Time zone">
        <Input value={zone} onChangeText={setZone} autoCapitalize="none" autoCorrect={false} placeholder="Africa/Windhoek" />
      </Field>
      <Small>Use a name like Africa/Windhoek or Africa/Johannesburg.</Small>
      <Choices label="Seasons follow the" options={['south', 'north'] as const} labels={{ south: 'Southern hemisphere', north: 'Northern hemisphere' }} value={hemisphere} onChange={setHemisphere} />
      <SwitchField label="I’m 18 or older" detail="Used later for adult-only community spaces. Never shown to anyone." value={adult} onChange={setAdult} />
      <FormError message={error} />
      <Action
        pending={pending}
        disabled={!changed}
        onPress={() => {
          if (!validZone(zone.trim())) {
            setError('That time zone isn’t recognised. Try Africa/Windhoek.')
            return
          }
          setPending(true)
          setError('')
          updateProfile((c) => ({ ...c, name: name.trim(), timeZone: zone.trim(), hemisphere, adult }))
            .then(() => notify('Profile saved'))
            .catch((cause) => setError(errorText(cause)))
            .finally(() => setPending(false))
        }}
      >
        Save changes
      </Action>
      <Small>Email and password will appear here once accounts are available.</Small>
    </Screen>
  )
}
