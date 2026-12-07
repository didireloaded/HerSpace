import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson, isDateKey } from '@/model'
import { useStore } from '@/store'
import { DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, PrivacyNote, Screen } from '@/ui'

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const phoneOk = (v: string) => /^[+()\-.\s\d]{5,}$/.test(v) && (v.match(/\d/g) ?? []).length >= 5

// CAREER-07 contact editor. Everything is typed in by hand: no phone-book import, no lookup, nothing sent, no reminders.
export default function ContactForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, status, reload, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === 'professional')
  const f = existing?.fields ?? {}
  const [name, setName] = useState(existing?.name ?? '')
  const [role, setRole] = useState(existing?.relation ?? '')
  const [company, setCompany] = useState(f.company ?? '')
  const [met, setMet] = useState(f.met ?? '')
  const [metOn, setMetOn] = useState(f.metOn ?? '')
  const [email, setEmail] = useState(f.email ?? '')
  const [phone, setPhone] = useState(f.phone ?? '')
  const [lastSpoke, setLastSpoke] = useState(f.lastSpoke ?? '')
  const [tags, setTags] = useState((existing?.tags ?? []).join(', '))
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit contact' : 'New contact'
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
        <Stack.Screen options={{ title: 'Contact' }} />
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
          if (email.trim() && !emailOk(email.trim())) return 'Check the email address, or leave it empty.'
          if (phone.trim() && !phoneOk(phone.trim())) return 'Check the phone number, or leave it empty.'
          if (metOn && !isDateKey(metOn)) return 'Pick a valid date for when you met, or clear it.'
          if (lastSpoke && !isDateKey(lastSpoke)) return 'Pick a valid last spoke date, or clear it.'
          const tagList = [...new Set(tags.split(',').map((t) => t.trim()).filter(Boolean))]
          const base = existing ? stripMeta(existing) : blankPerson('professional')
          await save(
            'person',
            {
              ...base,
              kind: 'professional',
              name: name.trim(),
              relation: role.trim(),
              tags: tagList,
              notes: notes.trim(),
              fields: {
                ...base.fields,
                company: company.trim(),
                met: met.trim(),
                metOn,
                email: email.trim(),
                phone: phone.trim(),
                lastSpoke,
              },
            },
            existing?.id,
          )
          goBack()
          notify('Contact saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('person', existing.id)
            router.dismissTo('/life/work/contacts' as Href)
            notify('Contact removed')
          })
        }
        deleteLabel="Remove this contact?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} autoCapitalize="words" />
        </Field>
        <Pair>
          <Field label="Role" optional>
            <Input value={role} onChangeText={setRole} maxLength={80} />
          </Field>
          <Field label="Company" optional>
            <Input value={company} onChangeText={setCompany} maxLength={80} />
          </Field>
        </Pair>
        <Field label="Where you met" optional>
          <Input value={met} onChangeText={setMet} maxLength={120} />
        </Field>
        <DateField label="When you met" value={metOn} onChange={setMetOn} optional />
        <Field label="Email" optional>
          <Input value={email} onChangeText={setEmail} maxLength={120} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        </Field>
        <Field label="Phone" optional>
          <Input value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
        </Field>
        <DateField label="Last spoke" value={lastSpoke} onChange={setLastSpoke} optional />
        <Field label="Tags, separated by commas" optional>
          <Input value={tags} onChangeText={setTags} maxLength={120} autoCapitalize="none" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
        <PrivacyNote>Saved on this phone only. Do not store passwords or ID numbers here.</PrivacyNote>
      </FormSheet>
    </>
  )
}
