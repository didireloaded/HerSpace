import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { goBack } from '@/hooks'
import { blankPerson, isDateKey } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, DateField, ErrorState, Field, FormSheet, Input, LoadingState, NotFoundState, Screen, Small } from '@/ui'

const commonServices = ['Plumber', 'Electrician', 'Cleaner', 'Gardener', 'Handyman', 'Painter', 'Pest control', 'Locksmith']

// HOME-12 Provider editor. Saved by her only. No ratings, reviews or booking; Call only opens the phone dialler.
export default function ProviderForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { status, reload, people, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === 'provider')
  const [name, setName] = useState(existing?.name ?? '')
  const [service, setService] = useState(existing?.relation ?? '')
  const [phone, setPhone] = useState(existing?.fields.phone ?? '')
  const [area, setArea] = useState(existing?.fields.area ?? '')
  const [lastJob, setLastJob] = useState(existing?.fields.lastJob ?? '')
  const [lastUsed, setLastUsed] = useState(existing?.fields.lastUsed ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [callError, setCallError] = useState('')

  const title = existing ? 'Edit provider' : 'New provider'
  const header = <Stack.Screen options={{ title }} />
  if (status.state === 'error')
    return (
      <Screen>
        {header}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {header}
        <LoadingState rows={3} />
      </Screen>
    )
  if (id && !existing)
    return (
      <Screen>
        {header}
        <NotFoundState what="provider" onBack={goBack} />
      </Screen>
    )

  const cleanPhone = phone.trim()

  return (
    <>
      {header}
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          if (cleanPhone && !/^[+()\d\s.-]{3,}$/.test(cleanPhone)) return 'Use digits, spaces, + and brackets only for the phone number.'
          if (lastUsed && !isDateKey(lastUsed)) return 'Enter the date as a valid day.'
          const base = existing ? stripId(existing) : blankPerson('provider')
          await save(
            'person',
            {
              ...base,
              kind: 'provider',
              name: name.trim(),
              relation: service.trim(),
              notes: notes.trim(),
              fields: { ...base.fields, phone: cleanPhone, area: area.trim(), lastJob: lastJob.trim(), lastUsed },
            },
            existing?.id,
          )
          goBack()
          notify(existing ? 'Provider updated' : 'Provider saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('person', existing.id)
            goBack()
            notify('Provider removed')
          })
        }
        deleteLabel="Remove this provider?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" />
        </Field>
        <Field label="Service">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {commonServices.map((s) => (
              <Chip key={s} label={s} selected={service.trim() === s} onPress={() => setService(s)} />
            ))}
          </View>
          <Input value={service} onChangeText={setService} maxLength={40} placeholder="Or type another service" />
        </Field>
        <Field label="Phone" optional>
          <Input value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
        </Field>
        {cleanPhone ? (
          <>
            <Action
              secondary
              icon="phone"
              onPress={() => {
                setCallError('')
                Linking.openURL(`tel:${cleanPhone.replace(/\s+/g, '')}`).catch(() => setCallError('Couldn’t open the phone dialler.'))
              }}
            >
              Call
            </Action>
            {callError ? <Small>{callError}</Small> : null}
          </>
        ) : null}
        <Field label="Area or address" optional>
          <Input value={area} onChangeText={setArea} maxLength={120} />
        </Field>
        <Field label="Last job" optional>
          <Input value={lastJob} onChangeText={setLastJob} maxLength={120} placeholder="What you last used them for" />
        </Field>
        <DateField label="Last used" value={lastUsed} onChange={setLastUsed} optional />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <Small>Only what you type is kept, on this phone. Nothing is rated, looked up or booked.</Small>
      </FormSheet>
    </>
  )
}

function stripId<T extends { id: string; revision: number; createdAt: string; updatedAt: string }>(x: T) {
  const { id: _i, revision: _r, createdAt: _c, updatedAt: _u, ...data } = x
  return data
}
