import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson, isDateKey, todayKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, PrivacyNote, Screen, SwitchField } from '@/ui'

type Kind = 'customer' | 'client'
const kinds: readonly Kind[] = ['customer', 'client']
const kindLabels = { customer: 'Customer', client: 'Client' }

// BIZ-04 and BIZ-15 editor. Details are typed in by her and stay on this phone. No import, no sending, no marketing list.
export default function CustomerForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, status, reload, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === 'customer')
  const f = existing?.fields ?? {}
  const [name, setName] = useState(existing?.name ?? '')
  const [kind, setKind] = useState<Kind>(f.type === 'client' ? 'client' : 'customer')
  const [business, setBusiness] = useState(f.business ?? '')
  const [phone, setPhone] = useState(f.phone ?? '')
  const [email, setEmail] = useState(f.email ?? '')
  const [work, setWork] = useState(f.work ?? '')
  const [since, setSince] = useState(f.since ?? '')
  const [consent, setConsent] = useState(f.consent === 'yes')
  const [tags, setTags] = useState((existing?.tags ?? []).join(', '))
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit person' : 'New person'
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <LoadingState rows={3} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          const ph = phone.trim()
          if (ph && (!/^[0-9+()\s-]+$/.test(ph) || ph.replace(/\D/g, '').length < 5)) return 'Enter a phone number with digits only, or leave it empty.'
          const em = email.trim()
          if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return 'Enter an email address like name@example.com, or leave it empty.'
          if (since && !isDateKey(since)) return 'Pick a valid date or clear it.'
          const base = existing ? stripMeta(existing) : blankPerson('customer')
          await save(
            'person',
            {
              ...base,
              name: name.trim(),
              tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
              notes: notes.trim(),
              fields: {
                ...base.fields,
                type: kind,
                business: business.trim(),
                phone: ph,
                email: em,
                work: work.trim(),
                since,
                consent: consent ? 'yes' : '',
                consentOn: consent ? (f.consent === 'yes' && f.consentOn ? f.consentOn : todayKey()) : '',
              },
            },
            existing?.id,
          )
          goBack()
          notify('Saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('person', existing.id)
            router.dismissTo('/life/business/customers' as Href)
            notify('Removed')
          })
        }
        deleteLabel="Remove this person and their details?"
      >
        <PrivacyNote>These are other people’s details. Keep only what you need.</PrivacyNote>
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} autoCapitalize="words" />
        </Field>
        <Choices label="Type" options={kinds} labels={kindLabels} value={kind} onChange={setKind} />
        <Field label="Business name" optional>
          <Input value={business} onChangeText={setBusiness} maxLength={80} autoCapitalize="words" />
        </Field>
        <Field label="Phone" optional>
          <Input value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
        </Field>
        <Field label="Email" optional>
          <Input value={email} onChangeText={setEmail} maxLength={120} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        </Field>
        <Field label={kind === 'client' ? 'Work I do for them' : 'What they usually buy'} optional>
          <Input value={work} onChangeText={setWork} maxLength={200} multiline />
        </Field>
        <DateField label="First worked together" value={since} onChange={setSince} optional />
        <SwitchField
          label="They agreed I can keep their details"
          value={consent}
          onChange={setConsent}
          detail={consent && f.consentOn ? `Noted on ${f.consentOn}` : undefined}
        />
        <Field label="Tags, separated by commas" optional>
          <Input value={tags} onChangeText={setTags} maxLength={120} autoCapitalize="none" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
