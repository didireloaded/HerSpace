import { Stack } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { bloodTypes, emergencyKey, parseCard, type EmergencyCard } from '@/features/emergency-card'
import { todayKey } from '@/model'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'

// SAFE-05 Emergency personal information card form. Every field is optional and kept on this phone only.
// It does not send anything to the contacts and stores no ID or passport numbers.
export default function EmergencyCardForm() {
  const { status, reload, profile, updateProfile, notify } = useStore()
  const [card, setCard] = useState<EmergencyCard>(() => parseCard(profile.extras[emergencyKey]))
  const title = <Stack.Screen options={{ title: 'Edit emergency card' }} />

  if (status.state === 'error')
    return (
      <Screen>
        {title}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {title}
        <LoadingState rows={3} />
      </Screen>
    )

  const set = (key: keyof EmergencyCard) => (value: string) => setCard((c) => ({ ...c, [key]: value }))

  return (
    <>
      {title}
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          const next: EmergencyCard = { ...card, updatedOn: todayKey() }
          for (const key of Object.keys(next) as (keyof EmergencyCard)[]) next[key] = next[key].trim()
          const value = JSON.stringify(next)
          await updateProfile((p) => ({ ...p, extras: { ...p.extras, [emergencyKey]: value } }))
          goBack()
          notify('Emergency card saved')
        }}
      >
        <Small>Every field is optional. Do not enter ID, passport or insurance numbers.</Small>
        <Field label="Name" optional>
          <Input value={card.name} onChangeText={set('name')} maxLength={80} autoCapitalize="words" />
        </Field>
        <Choices
          label="Blood type"
          optional
          options={bloodTypes}
          value={card.bloodType as (typeof bloodTypes)[number] | ''}
          onChange={(v) => setCard((c) => ({ ...c, bloodType: c.bloodType === v ? '' : v }))}
        />
        <Field label="Medical conditions" optional>
          <Input value={card.conditions} onChangeText={set('conditions')} maxLength={500} multiline />
        </Field>
        <Field label="Medicines" optional>
          <Input value={card.medicines} onChangeText={set('medicines')} maxLength={500} multiline />
        </Field>
        <Field label="Allergies" optional>
          <Input value={card.allergies} onChangeText={set('allergies')} maxLength={500} multiline />
        </Field>
        <Field label="First contact name" optional>
          <Input value={card.contact1Name} onChangeText={set('contact1Name')} maxLength={80} autoCapitalize="words" />
        </Field>
        <Field label="First contact phone" optional>
          <Input value={card.contact1Phone} onChangeText={set('contact1Phone')} maxLength={30} keyboardType="phone-pad" />
        </Field>
        <Field label="Second contact name" optional>
          <Input value={card.contact2Name} onChangeText={set('contact2Name')} maxLength={80} autoCapitalize="words" />
        </Field>
        <Field label="Second contact phone" optional>
          <Input value={card.contact2Phone} onChangeText={set('contact2Phone')} maxLength={30} keyboardType="phone-pad" />
        </Field>
        <Field label="Notes" optional>
          <Input value={card.notes} onChangeText={set('notes')} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
