import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, itemsIn, peopleOf, todayKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small, SwitchField } from '@/ui'

const occasions = ['Birthday', 'Christmas', 'Wedding', 'Thank you', 'Other'] as const

// SHOP-13 / SOCIAL-03 gift idea editor. Everything is typed in by her: no products, shop links or prices are added or looked up.
export default function GiftEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, people, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'gift').find((g) => g.id === id)
  const friends = peopleOf(people, 'friend')
  const [name, setName] = useState(existing?.name ?? '')
  const [personId, setPersonId] = useState(existing?.personId ?? '')
  const [occasion, setOccasion] = useState(existing?.fields.occasion ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [price, setPrice] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [done, setDone] = useState(existing?.done ?? false)
  const [date, setDate] = useState(existing?.date ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift idea' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift idea' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = price.trim() ? parseMoneyInput(price, currency) : null
  const names: Record<string, string> = {}
  for (const f of friends) names[f.id] = f.name || 'Unnamed'
  const personOptions = friends.map((f) => f.id)
  const presetOccasion = (occasions as readonly string[]).includes(occasion) ? occasion : occasion ? 'Other' : ''

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit gift idea' : 'New gift idea' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the gift idea.'
          if (price.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the price as a number, like 250.00, or leave it empty.'
          const url = link.trim()
          if (url && !/^https:\/\/\S+$/i.test(url)) return 'A link must start with https:// or be left empty.'
          if (done && date && !isDateKey(date)) return 'Pick a valid date or clear it.'
          const base = existing ? stripMeta(existing) : blankItem('gift')
          await save(
            'item',
            {
              ...base,
              collection: 'gift',
              name: name.trim(),
              personId: friends.some((f) => f.id === personId) ? personId : '',
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              link: url,
              done,
              date: done ? date || todayKey() : '',
              notes: notes.trim(),
              fields: { ...base.fields, occasion: occasion.trim() },
            },
            existing?.id,
          )
          goBack()
          notify('Gift idea saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Gift idea removed')
          })
        }
        deleteLabel="Remove this gift idea?"
      >
        <Field label="Gift idea">
          <Input value={name} onChangeText={setName} maxLength={120} autoFocus={!existing} placeholder="Linen apron" />
        </Field>
        {personOptions.length ? (
          <Choices
            label="Who it is for"
            optional
            options={personOptions}
            labels={names}
            value={friends.some((f) => f.id === personId) ? personId : ''}
            onChange={(v) => setPersonId(v === personId ? '' : v)}
          />
        ) : (
          <Small>No people saved yet, so this idea will sit under Anyone. Add people under People to choose one.</Small>
        )}
        <Choices
          label="Occasion"
          optional
          options={occasions}
          value={presetOccasion as (typeof occasions)[number] | ''}
          onChange={(o) => setOccasion(o === presetOccasion ? '' : o === 'Other' ? 'Other' : o)}
        />
        {presetOccasion === 'Other' ? (
          <Field label="Occasion in your words" optional>
            <Input value={occasion === 'Other' ? '' : occasion} onChangeText={(t) => setOccasion(t || 'Other')} maxLength={60} />
          </Field>
        ) : null}
        <Pair>
          <Field label="Price" optional>
            <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <Field label="Link" optional>
          <Input
            value={link}
            onChangeText={setLink}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={500}
            placeholder="https://"
          />
        </Field>
        <SwitchField
          label="Given"
          value={done}
          onChange={(v) => {
            setDone(v)
            if (v && !date) setDate(todayKey())
          }}
        />
        {done ? <DateField label="Date given" value={date} onChange={setDate} optional /> : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
