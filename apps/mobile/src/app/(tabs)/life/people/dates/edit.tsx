import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import {
  dateStatusLabels,
  dateStatuses,
  isTimeText,
  parseChecklist,
  statusOf,
  stringifyChecklist,
  type CheckEntry,
  type DateStatus,
} from '@/features/datenight'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, itemsIn, peopleOf } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import {
  Checkbox,
  Choices,
  DateField,
  ErrorState,
  Field,
  FormSheet,
  IconButton,
  Input,
  LoadingState,
  Pair,
  Screen,
  Small,
  TextAction,
  TimeField,
} from '@/ui'

// SOCIAL-05 date night editor. Everything is typed in by her: no ideas, venues or bookings are suggested, and nothing is sent to the other person.
export default function DateEdit() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, people, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'datenight').find((i) => i.id === id)
  const friends = peopleOf(people, 'friend')
  const [name, setName] = useState(existing?.name ?? '')
  const [state, setState] = useState<DateStatus>(existing ? statusOf(existing) : 'idea')
  const [date, setDate] = useState(existing?.date ?? '')
  const [time, setTime] = useState(existing?.fields.time ?? '')
  const [place, setPlace] = useState(existing?.fields.place ?? '')
  const [personId, setPersonId] = useState(existing?.personId ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [cost, setCost] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [checklist, setChecklist] = useState<CheckEntry[]>(() => parseChecklist(existing?.fields.checklist))
  const [entry, setEntry] = useState('')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Date night' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Date night' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = cost.trim() ? parseMoneyInput(cost, currency) : null
  const names: Record<string, string> = {}
  for (const f of friends) names[f.id] = f.name || 'Unnamed'
  const addEntry = () => {
    const text = entry.trim()
    if (!text) return
    setChecklist((c) => [...c, { text, done: false }])
    setEntry('')
  }

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit date night' : 'New date night' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter what the date night is.'
          if (state === 'planned' && !isDateKey(date)) return 'Pick a date for a planned date night.'
          if (date && !isDateKey(date)) return 'Pick a valid date or clear it.'
          if (time && !isTimeText(time)) return 'Enter the time as HH:MM, like 19:30, or clear it.'
          if (cost.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the cost as a number, like 350.00, or leave it empty.'
          const pending = entry.trim()
          const list = pending ? [...checklist, { text: pending, done: false }] : checklist
          const base = existing ? stripMeta(existing) : blankItem('datenight')
          await save(
            'item',
            {
              ...base,
              collection: 'datenight',
              name: name.trim(),
              status: state,
              date: state === 'idea' ? '' : date,
              personId: friends.some((f) => f.id === personId) ? personId : '',
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              done: state === 'done',
              notes: state === 'done' ? notes.trim() : '',
              fields: {
                ...base.fields,
                time: state === 'idea' ? '' : time,
                place: place.trim(),
                checklist: stringifyChecklist(list),
              },
            },
            existing?.id,
          )
          goBack()
          notify('Date night saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Date night removed')
          })
        }
        deleteLabel="Remove this date night?"
      >
        <Field label="What">
          <Input value={name} onChangeText={setName} maxLength={100} autoFocus={!existing} placeholder="Picnic at the dunes" />
        </Field>
        <Choices label="Status" options={dateStatuses} value={state} onChange={setState} labels={dateStatusLabels} />
        {state !== 'idea' ? (
          <>
            <DateField label="Date" value={date} onChange={setDate} optional={state === 'done'} />
            <TimeField label="Time" value={time} onChange={setTime} optional />
          </>
        ) : null}
        <Field label="Where" optional>
          <Input value={place} onChangeText={setPlace} maxLength={100} />
        </Field>
        {friends.length ? (
          <Choices
            label="Who with"
            optional
            options={friends.map((f) => f.id)}
            labels={names}
            value={personId}
            onChange={(v) => setPersonId(v === personId ? '' : v)}
          />
        ) : (
          <Small>Add someone under friends to choose who it is with. You can leave this empty.</Small>
        )}
        <Pair>
          <Field label="Rough cost" optional>
            <Input value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}

        <View style={{ gap: space.s }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>What to bring or book</Text>
          {checklist.map((c, i) => (
            <View key={`${i}-${c.text}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
              <Checkbox
                checked={c.done}
                label={`${c.text}, ${c.done ? 'ready' : 'not ready'}`}
                onPress={() => setChecklist((l) => l.map((e, j) => (j === i ? { ...e, done: !e.done } : e)))}
              />
              <Text style={[type.body, { color: p.ink, flex: 1 }]}>{c.text}</Text>
              <IconButton icon="trash" label={`Remove ${c.text}`} onPress={() => setChecklist((l) => l.filter((_, j) => j !== i))} />
            </View>
          ))}
          <Input
            value={entry}
            onChangeText={setEntry}
            maxLength={80}
            placeholder="Blanket"
            returnKeyType="done"
            onSubmitEditing={addEntry}
            accessibilityLabel="New checklist item"
          />
          <View style={{ alignItems: 'flex-start' }}>
            <TextAction icon="plus" onPress={addEntry}>
              Add to list
            </TextAction>
          </View>
          <Small>This list stays on your phone. Nothing is booked for you.</Small>
        </View>

        {state === 'done' ? (
          <Field label="How it went" optional>
            <Input value={notes} onChangeText={setNotes} maxLength={500} multiline placeholder="A private note, only for you" />
          </Field>
        ) : null}
      </FormSheet>
    </>
  )
}
