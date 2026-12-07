import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { kindOf, PLACE, placeKinds, placeKindLabels, type PlaceKind } from '@/features/places'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, currencies, isDateKey, isHttpsUrl, itemsIn } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { Choices, Chip, DateField, ErrorState, Field, FieldLabel, FormSheet, Input, LoadingState, Pair, Screen, Small, SwitchField } from '@/ui'
import { space } from '@/theme'

// TRAVEL-03 and TRAVEL-15 place editor. Notes, best time, cost and link are what she typed. Nothing is looked up, advised or mapped.
export default function PlaceForm() {
  const { id, kind: kindParam } = useLocalSearchParams<{ id?: string; kind?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === PLACE)
  const [kind, setKind] = useState<PlaceKind>(existing ? kindOf(existing) : kindParam === 'experience' ? 'experience' : 'destination')
  const [name, setName] = useState(existing?.name ?? '')
  const [area, setArea] = useState(existing?.fields.area ?? '')
  const [refId, setRefId] = useState(existing?.refId ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [when, setWhen] = useState(existing?.fields.when ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [cost, setCost] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [done, setDone] = useState(existing?.done ?? false)
  const [date, setDate] = useState(existing?.date ?? '')
  const [tags, setTags] = useState(existing?.tags.join(', ') ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit place' : 'New place' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Place' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const destinations = itemsIn(items, PLACE)
    .filter((i) => kindOf(i) === 'destination' && i.id !== existing?.id)
    .sort((a, b) => a.name.localeCompare(b.name))
  const parsed = cost.trim() ? parseMoneyInput(cost, currency) : null
  const label = kind === 'destination' ? 'destination' : 'experience'

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit place' : 'New place' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          if (cost.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the cost as a number, like 1500.00, or leave it empty.'
          if (link.trim() && !isHttpsUrl(link.trim())) return 'Links need to start with https:// so they open safely.'
          if (done && date && !isDateKey(date)) return 'Pick a valid date or clear it.'

          let kept = photo
          if (photo && photo !== existing?.photo) kept = keepFile(photo, existing?.id ?? 'place', 'items')
          if (existing?.photo && existing.photo !== kept) discardPhoto(existing.photo)

          const fields: Record<string, string> = { ...(existing?.fields ?? {}) }
          const set = (k: string, v: string) => {
            if (v) fields[k] = v
            else delete fields[k]
          }
          set('area', area.trim())
          set('when', when.trim())

          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(PLACE)),
              collection: PLACE,
              name: name.trim(),
              status: kind,
              refId: kind === 'experience' && destinations.some((d) => d.id === refId) ? refId : '',
              notes: notes.trim(),
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              link: link.trim(),
              photo: kept,
              done,
              date: done ? date : '',
              tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
              fields,
            },
            existing?.id,
          )
          goBack()
          notify('Place saved')
        }}
        onDelete={
          existing &&
          (async () => {
            discardPhoto(existing.photo)
            await remove('item', existing.id)
            goBack()
            notify('Place removed')
          })
        }
        deleteLabel={`Remove this ${label}?`}
      >
        <Choices label="Kind" options={placeKinds} value={kind} onChange={setKind} labels={placeKindLabels} />
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={100} autoFocus={!existing} />
        </Field>
        <Field label="Country or area" optional>
          <Input value={area} onChangeText={setArea} maxLength={100} />
        </Field>
        {kind === 'experience' ? (
          <View style={{ gap: space.s }}>
            <FieldLabel label="Belongs to destination" optional />
            {destinations.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
                {destinations.map((d) => (
                  <Chip key={d.id} label={d.name || 'Untitled'} selected={refId === d.id} onPress={() => setRefId(refId === d.id ? '' : d.id)} />
                ))}
              </View>
            ) : (
              <Small>Save a destination first to link an experience to it.</Small>
            )}
          </View>
        ) : null}
        <Field label="Why you want to go" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
        <Field label="Best time of year" optional>
          <Input value={when} onChangeText={setWhen} maxLength={100} placeholder="Your own words" />
        </Field>
        <Pair>
          <Field label="Rough cost" optional>
            <Input value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : <Small>Your own estimate. Nothing is looked up.</Small>}
        <Field label="Link" optional>
          <Input value={link} onChangeText={setLink} maxLength={500} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} hint="Your own photo. It stays on this phone." />
        <SwitchField label="Done" value={done} onChange={setDone} detail={`Switch on once you have ${kind === 'destination' ? 'been' : 'done it'}.`} />
        {done ? <DateField label="Date" value={date} onChange={setDate} optional /> : null}
        <Field label="Tags" optional>
          <Input value={tags} onChangeText={setTags} maxLength={120} placeholder="Separate with commas" />
        </Field>
      </FormSheet>
    </>
  )
}
