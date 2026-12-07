import { parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import {
  courseCollection, courseKinds, courseStatuses, courseStatusLabels, isCourseKind, isHttpsLink, meetsInPerson, statusOf, wholeNumber,
  type CourseKind, type CourseStatus,
} from '@/features/courses'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, itemsIn } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// LEARN-07 and LEARN-12 editor. Everything is typed in by her. No lesson, price or date is fetched, and no deadline or streak is added.
export default function CourseEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, courseCollection).find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [kind, setKind] = useState<CourseKind | ''>(isCourseKind(existing?.fields.kind ?? '') ? (existing?.fields.kind as CourseKind) : '')
  const [provider, setProvider] = useState(existing?.fields.provider ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [lessons, setLessons] = useState(existing?.fields.lessons ?? '')
  const [done, setDone] = useState(existing?.quantity != null ? String(existing.quantity) : '')
  const [cost, setCost] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [state, setState] = useState<CourseStatus>(existing ? statusOf(existing) : 'planned')
  const [place, setPlace] = useState(existing?.fields.place ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit course or class' : 'New course or class'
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
        <Stack.Screen options={{ title: 'Course or class' }} />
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
          if (!name.trim()) return 'Enter a title.'
          if (link.trim() && !isHttpsLink(link)) return 'Enter a link that starts with https://, or clear it.'
          if (date && !isDateKey(date)) return 'Pick a valid start date or clear it.'
          if (until && !isDateKey(until)) return 'Pick a valid end date or clear it.'
          if (date && until && until < date) return 'The end date cannot be before the start date.'
          const total = lessons.trim() ? wholeNumber(lessons) : null
          if (lessons.trim() && (total === null || total < 1)) return 'Enter total lessons as a whole number, like 12, or clear it.'
          const finished = done.trim() ? wholeNumber(done) : null
          if (done.trim() && finished === null) return 'Enter lessons done as a whole number, like 4, or clear it.'
          if (total !== null && finished !== null && finished > total) return 'Lessons done cannot be more than the total.'
          const parsed = cost.trim() ? parseMoneyInput(cost, currency) : null
          if (cost.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the cost as a number, like 49.00, or clear it.'

          const base = existing ? stripMeta(existing) : blankItem(courseCollection)
          const fields = { ...base.fields }
          const put = (key: string, value: string) => {
            if (value) fields[key] = value
            else delete fields[key]
          }
          put('kind', kind)
          put('provider', provider.trim())
          put('lessons', total !== null ? String(total) : '')
          put('place', meetsInPerson(kind) ? place.trim() : '')

          await save(
            'item',
            {
              ...base,
              name: name.trim(),
              status: state,
              link: link.trim(),
              date,
              until,
              quantity: finished,
              unit: finished !== null ? 'lesson' : '',
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              notes: notes.trim(),
              fields,
            },
            existing?.id,
          )
          goBack()
          notify('Saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Removed')
          })
        }
        deleteLabel="Remove this course or class?"
      >
        <Field label="Title">
          <Input value={name} onChangeText={setName} maxLength={100} autoFocus={!existing} placeholder="Intro to pottery" />
        </Field>
        <Choices label="Kind" optional options={courseKinds} value={kind} onChange={(k) => setKind(k === kind ? '' : k)} />
        <Field label="Provider" optional>
          <Input value={provider} onChangeText={setProvider} maxLength={80} />
        </Field>
        {meetsInPerson(kind) ? (
          <Field label="Where it happens" optional>
            <Input value={place} onChangeText={setPlace} maxLength={100} />
          </Field>
        ) : null}
        <Field label="Link" optional>
          <Input value={link} onChangeText={setLink} maxLength={300} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <Small>The link is only opened by you. Do not store logins or passwords here.</Small>
        <Choices label="Status" options={courseStatuses} labels={courseStatusLabels} value={state} onChange={setState} />
        <DateField label="Start date" value={date} onChange={setDate} optional />
        <DateField label="End date" value={until} onChange={setUntil} optional />
        <Pair>
          <Field label="Total lessons" optional>
            <Input value={lessons} onChangeText={setLessons} keyboardType="number-pad" maxLength={4} placeholder="12" />
          </Field>
          <Field label="Lessons done" optional>
            <Input value={done} onChangeText={setDone} keyboardType="number-pad" maxLength={4} placeholder="0" />
          </Field>
        </Pair>
        <Pair>
          <Field label="Cost" optional>
            <Input value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
