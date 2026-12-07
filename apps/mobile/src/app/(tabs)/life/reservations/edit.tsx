import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, PrivacyNote, Screen, Small } from '@/ui'

// TRAVEL-05, TRAVEL-06, SOCIAL-14 reservation editor. Your own note about a booking made elsewhere: nothing is booked, checked or changed from here.
const kinds = ['hotel', 'flight', 'dinner', 'other'] as const
type Kind = (typeof kinds)[number]
const kindLabels: Record<Kind, string> = { hotel: 'Hotel', flight: 'Flight', dinner: 'Dinner', other: 'Other' }
const namePlaceholder: Record<Kind, string> = { hotel: 'Hotel name', flight: 'Airline', dinner: 'Restaurant', other: 'Name' }
const timePattern = /^([01]?\d|2[0-3]):[0-5]\d$/

export default function ReservationForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, projects, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === 'reservation')
  const f = existing?.fields ?? {}
  const [kind, setKind] = useState<Kind>((kinds as readonly string[]).includes(existing?.status ?? '') ? (existing?.status as Kind) : 'hotel')
  const [name, setName] = useState(existing?.name ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [time, setTime] = useState(f.time ?? '')
  const [from, setFrom] = useState(f.from ?? '')
  const [to, setTo] = useState(f.to ?? '')
  const [flight, setFlight] = useState(f.flight ?? '')
  const [ref, setRef] = useState(f.ref ?? '')
  const [address, setAddress] = useState(f.address ?? '')
  const [people, setPeople] = useState(existing?.quantity != null ? String(existing.quantity) : '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [cost, setCost] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [tripId, setTripId] = useState(existing?.refId ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit reservation' : 'New reservation'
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
        <Stack.Screen options={{ title: 'Reservation' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const trips = projects.filter((t) => t.kind === 'trip' && (!t.archived || t.id === tripId))
  const parsed = cost.trim() ? parseMoneyInput(cost, currency) : null

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the name of the place or airline.'
          if (!isDateKey(date)) return 'Pick a start date.'
          if (kind === 'hotel' && until && (!isDateKey(until) || until < date)) return 'The end date cannot be before the start date.'
          const t = time.trim()
          if (t && !timePattern.test(t)) return 'Enter the time as HH:MM, like 18:30, or leave it empty.'
          const n = people.trim()
          if (n && (!/^\d+$/.test(n) || Number(n) < 1 || Number(n) > 999)) return 'Enter the number of people as a whole number, like 2.'
          if (cost.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the cost as a number, like 1200.00, or leave it empty.'
          const fields: Record<string, string> = { ...(existing?.fields ?? {}) }
          const put = (key: string, value: string) => {
            if (value.trim()) fields[key] = value.trim()
            else delete fields[key]
          }
          put('time', t ? t.padStart(5, '0') : '')
          put('from', kind === 'flight' ? from : '')
          put('to', kind === 'flight' ? to : '')
          put('flight', kind === 'flight' ? flight : '')
          put('ref', ref)
          put('address', address)
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem('reservation')),
              name: name.trim(),
              status: kind,
              date,
              until: kind === 'hotel' ? until : '',
              quantity: n ? Number(n) : null,
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              refId: tripId,
              notes: notes.trim(),
              fields,
            },
            existing?.id,
          )
          goBack()
          notify('Reservation saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Reservation removed')
          })
        }
        deleteLabel="Remove this reservation?"
      >
        <PrivacyNote>Do not type passport numbers or card details here. This is only your own note of a booking made elsewhere.</PrivacyNote>
        <Choices label="Type" options={kinds} labels={kindLabels} value={kind} onChange={setKind} />
        <Field label={kind === 'flight' ? 'Airline' : kind === 'dinner' ? 'Restaurant' : kind === 'hotel' ? 'Hotel' : 'Name'}>
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder={namePlaceholder[kind]} />
        </Field>
        {kind === 'flight' ? (
          <>
            <Pair>
              <Field label="From" optional>
                <Input value={from} onChangeText={setFrom} maxLength={60} placeholder="Windhoek" />
              </Field>
              <Field label="To" optional>
                <Input value={to} onChangeText={setTo} maxLength={60} placeholder="Cape Town" />
              </Field>
            </Pair>
            <Field label="Flight number" optional>
              <Input value={flight} onChangeText={setFlight} maxLength={20} autoCapitalize="characters" autoCorrect={false} />
            </Field>
          </>
        ) : null}
        <DateField label={kind === 'hotel' ? 'Check-in date' : 'Date'} value={date} onChange={setDate} />
        {kind === 'hotel' ? <DateField label="Check-out date" value={until} onChange={setUntil} optional /> : null}
        <Field label="Time" optional>
          <Input value={time} onChangeText={setTime} maxLength={5} keyboardType="numbers-and-punctuation" placeholder="HH:MM" />
        </Field>
        <Field label="Booking reference" optional>
          <Input value={ref} onChangeText={setRef} maxLength={40} autoCapitalize="characters" autoCorrect={false} />
        </Field>
        {kind !== 'flight' ? (
          <Field label="Address" optional>
            <Input value={address} onChangeText={setAddress} maxLength={160} multiline />
          </Field>
        ) : null}
        <Field label="Number of people" optional>
          <Input value={people} onChangeText={setPeople} keyboardType="number-pad" maxLength={3} placeholder="2" />
        </Field>
        <Pair>
          <Field label="Cost" optional>
            <Input value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        {trips.length ? (
          <Choices
            label="Trip"
            optional
            options={trips.map((t) => t.id)}
            labels={Object.fromEntries(trips.map((t) => [t.id, t.title || 'Untitled trip']))}
            value={tripId}
            onChange={(v) => setTripId(v === tripId ? '' : v)}
          />
        ) : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
