import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { dialUrl, isEmail, isPhone, openOccasions, stateOf, VENDOR, vendorServices, vendorStates, type VendorState } from '@/features/vendors'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson, currencies } from '@/model'
import { useStore } from '@/store'
import { Action, Choices, ErrorState, Field, FormSheet, Input, LoadingState, Pair, PrivacyNote, Screen, Small, SwitchField } from '@/ui'

// EVENT-10 vendor editor. "Booked" is her own note, not a confirmation. Nothing is sent, booked or rated.
export default function VendorForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, projects, status, reload, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === VENDOR)
  const f = existing?.fields ?? {}
  const [name, setName] = useState(existing?.name ?? '')
  const [service, setService] = useState(existing?.relation ?? '')
  const [contact, setContact] = useState(f.contact ?? '')
  const [phone, setPhone] = useState(f.phone ?? '')
  const [email, setEmail] = useState(f.email ?? '')
  const [state, setState] = useState<VendorState | ''>(existing ? stateOf(existing) : '')
  const [quote, setQuote] = useState(f.quoteMinor && Number.isInteger(Number(f.quoteMinor)) ? (Number(f.quoteMinor) / 100).toFixed(2) : '')
  const [currency, setCurrency] = useState<CurrencyCode>((currencies.find((c) => c === f.currency) ?? 'NAD') as CurrencyCode)
  const [deposit, setDeposit] = useState(f.deposit === 'yes')
  const [refId, setRefId] = useState(f.refId ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [callError, setCallError] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit vendor' : 'New vendor' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Vendor' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const occasions = openOccasions(projects)
  // Keep a link to an occasion that has since been archived, so saving does not drop it silently.
  const linked = refId && !occasions.some((o) => o.id === refId) ? projects.find((o) => o.id === refId) : undefined
  const parsed = quote.trim() ? parseMoneyInput(quote, currency) : null
  const savedPhone = (existing?.fields.phone ?? '').trim()

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit vendor' : 'New vendor' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the business name.'
          if (phone.trim() && !isPhone(phone)) return 'Enter a phone number with digits only, or leave it empty.'
          if (email.trim() && !isEmail(email)) return 'Enter an email like name@example.com, or leave it empty.'
          if (quote.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the quote as a number, like 4500.00, or leave it empty.'
          await save(
            'person',
            {
              ...(existing ? stripMeta(existing) : blankPerson(VENDOR)),
              name: name.trim(),
              relation: service.trim(),
              notes: notes.trim(),
              fields: {
                ...(existing?.fields ?? {}),
                contact: contact.trim(),
                phone: phone.trim(),
                email: email.trim(),
                state,
                quoteMinor: parsed ? String(parsed.amountMinor) : '',
                currency,
                deposit: deposit ? 'yes' : '',
                refId,
              },
            },
            existing?.id,
          )
          goBack()
          notify('Vendor saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('person', existing.id)
            goBack()
            notify('Vendor removed')
          })
        }
        deleteLabel="Remove this vendor?"
      >
        <Field label="Business name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} />
        </Field>
        <Choices label="Service" optional options={vendorServices} value={vendorServices.find((s) => s === service) ?? ''} onChange={(s) => setService(s === service ? '' : s)} />
        <Field label="Or type another service" optional>
          <Input value={service} onChangeText={setService} maxLength={40} />
        </Field>
        <Choices label="Where you are with them" optional options={vendorStates} value={state} onChange={(s) => setState(s === state ? '' : s)} />
        <Small>Booked is your own note. It is not confirmed by the vendor.</Small>
        <Field label="Contact person" optional>
          <Input value={contact} onChangeText={setContact} maxLength={80} />
        </Field>
        <Field label="Phone" optional>
          <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={24} />
        </Field>
        <Field label="Email" optional>
          <Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={120} />
        </Field>
        <Pair>
          <Field label="Quoted price" optional>
            <Input value={quote} onChangeText={setQuote} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <SwitchField label="Deposit paid" value={deposit} onChange={setDeposit} />
        {occasions.length > 0 || linked ? (
          <Choices
            label="Occasion"
            optional
            options={[...occasions, ...(linked ? [linked] : [])].map((o) => o.id)}
            labels={Object.fromEntries([...occasions, ...(linked ? [linked] : [])].map((o) => [o.id, o.title || 'Untitled occasion']))}
            value={refId}
            onChange={(o) => setRefId(o === refId ? '' : o)}
          />
        ) : (
          <Small>Add an occasion under Events to link this vendor to it.</Small>
        )}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <PrivacyNote>Do not enter bank or card details here. They are not needed and are not stored on purpose.</PrivacyNote>
        {savedPhone ? (
          <Action
            secondary
            icon="phone"
            onPress={() => {
              setCallError('')
              void Linking.openURL(dialUrl(savedPhone)).catch(() => setCallError('Couldn’t open the dialler.'))
            }}
          >
            {`Call ${existing?.name ?? 'vendor'}`}
          </Action>
        ) : null}
        {callError ? <Small>{callError}</Small> : null}
      </FormSheet>
    </>
  )
}
