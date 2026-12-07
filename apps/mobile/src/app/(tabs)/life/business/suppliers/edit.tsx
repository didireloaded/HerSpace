import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson } from '@/model'
import { useStore } from '@/store'
import { ErrorState, Field, FormSheet, Input, LoadingState, PrivacyNote, Screen } from '@/ui'

// BIZ-09 supplier editor. Only what she types is stored. No bank details, ratings, prices, ordering or messaging.
export default function SupplierEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, status, reload, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === 'supplier')
  const f = existing?.fields ?? {}
  const [name, setName] = useState(existing?.name ?? '')
  const [supplies, setSupplies] = useState(existing?.relation ?? '')
  const [contact, setContact] = useState(f.contact ?? '')
  const [phone, setPhone] = useState(f.phone ?? '')
  const [email, setEmail] = useState(f.email ?? '')
  const [site, setSite] = useState(f.site ?? '')
  const [leadTime, setLeadTime] = useState(f.leadTime ?? '')
  const [terms, setTerms] = useState(f.terms ?? '')
  const [minOrder, setMinOrder] = useState(f.minOrder ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit supplier' : 'New supplier'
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
        <Stack.Screen options={{ title: 'Supplier' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          const phoneText = phone.trim()
          const emailText = email.trim()
          const siteText = site.trim()
          if (!name.trim()) return 'Enter a business or person name.'
          if (phoneText && !/^\+?[\d\s().-]{5,}$/.test(phoneText)) return 'Enter a phone number with digits only, or leave it empty.'
          if (emailText && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailText)) return 'Enter an email address like name@example.com, or leave it empty.'
          if (siteText && !/^https:\/\/[^\s/]+\.[^\s/]+\S*$/i.test(siteText)) return 'The website must start with https://, or leave it empty.'
          await save(
            'person',
            {
              ...(existing ? stripMeta(existing) : blankPerson('supplier')),
              name: name.trim(),
              relation: supplies.trim(),
              notes: notes.trim(),
              fields: {
                ...(existing?.fields ?? {}),
                contact: contact.trim(),
                phone: phoneText,
                email: emailText,
                site: siteText,
                leadTime: leadTime.trim(),
                terms: terms.trim(),
                minOrder: minOrder.trim(),
              },
            },
            existing?.id,
          )
          goBack()
          notify('Supplier saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('person', existing.id)
            goBack()
            notify('Supplier removed')
          })
        }
        deleteLabel="Remove this supplier?"
      >
        <Field label="Business or person name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} />
        </Field>
        <Field label="What they supply" optional>
          <Input value={supplies} onChangeText={setSupplies} maxLength={60} placeholder="Packaging" />
        </Field>
        <Field label="Contact person" optional>
          <Input value={contact} onChangeText={setContact} maxLength={80} />
        </Field>
        <Field label="Phone" optional>
          <Input value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
        </Field>
        <Field label="Email" optional>
          <Input value={email} onChangeText={setEmail} maxLength={120} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        </Field>
        <Field label="Website" optional>
          <Input value={site} onChangeText={setSite} maxLength={200} keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="https://" />
        </Field>
        <Field label="Usual lead time" optional>
          <Input value={leadTime} onChangeText={setLeadTime} maxLength={60} placeholder="About a week" />
        </Field>
        <Field label="Payment terms" optional>
          <Input value={terms} onChangeText={setTerms} maxLength={120} />
        </Field>
        <Field label="Minimum order" optional>
          <Input value={minOrder} onChangeText={setMinOrder} maxLength={120} />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <PrivacyNote>Bank account details are not stored here. Keep them somewhere safe.</PrivacyNote>
      </FormSheet>
    </>
  )
}
