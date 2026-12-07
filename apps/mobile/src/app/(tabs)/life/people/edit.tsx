import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankPerson, isDateKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, PrivacyNote, Screen, SwitchField } from '@/ui'
import { readBirthday, unknownYear } from './birthdays'

// SOCIAL-01/02 Person editor. Everything is typed by you and stays on this phone. No contacts import, no scores.
const relations = ['Friend', 'Family', 'Partner', 'Colleague', 'Other']

export default function PersonForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, status, reload, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id && x.kind === 'friend')
  const saved = readBirthday(existing?.birthday ?? '')
  const [name, setName] = useState(existing?.name ?? '')
  const [relation, setRelation] = useState(existing?.relation ?? '')
  const [hasBirthday, setHasBirthday] = useState(!!saved)
  const [yearUnknown, setYearUnknown] = useState(saved ? saved.year === null : false)
  const [full, setFull] = useState(saved && saved.year !== null ? existing!.birthday : '')
  const [day, setDay] = useState(saved && saved.year === null ? String(saved.day) : '')
  const [month, setMonth] = useState(saved && saved.year === null ? String(saved.month) : '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [likes, setLikes] = useState(existing?.fields.likes ?? '')
  const [dislikes, setDislikes] = useState(existing?.fields.dislikes ?? '')
  const title = existing ? 'Edit person' : 'Add a person'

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
        <Stack.Screen options={{ title: 'Person' }} />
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
          if (!name.trim()) return 'Enter a name.'
          let birthday = ''
          if (hasBirthday) {
            if (yearUnknown) {
              const d = Number(day)
              const m = Number(month)
              birthday = `${unknownYear}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
              if (!Number.isInteger(d) || !Number.isInteger(m) || !readBirthday(birthday)) return 'Enter the day and month as numbers, like 14 and 3.'
            } else {
              if (!isDateKey(full) || !readBirthday(full) || full.startsWith(unknownYear)) return 'Pick a valid birthday, or switch it off.'
              if (full > new Date().toISOString().slice(0, 10)) return 'The birthday is in the future. Check the year.'
              birthday = full
            }
          }
          const base = existing ? stripMeta(existing) : blankPerson('friend')
          await save(
            'person',
            {
              ...base,
              kind: 'friend',
              name: name.trim(),
              relation: relation.trim(),
              birthday,
              notes: notes.trim(),
              fields: { ...base.fields, likes: likes.trim(), dislikes: dislikes.trim() },
            },
            existing?.id,
          )
          goBack()
          notify('Person saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('person', existing.id)
            router.dismissTo('/life/people' as Href)
            notify('Person removed')
          })
        }
        deleteLabel="Remove this person and their notes?"
      >
        <PrivacyNote>Private notes. They stay on this phone and are not shared.</PrivacyNote>
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} />
        </Field>
        <Choices
          label="Relation"
          optional
          options={relations}
          value={relations.includes(relation) ? relation : ''}
          onChange={(r) => setRelation(r === relation ? '' : r)}
        />
        <Field label="Or write your own" optional>
          <Input value={relation} onChangeText={setRelation} maxLength={40} placeholder="Neighbour" />
        </Field>

        <SwitchField label="Has a birthday" value={hasBirthday} onChange={setHasBirthday} />
        {hasBirthday ? (
          <>
            <SwitchField label="Year unknown" detail="No age is shown when the year is not known." value={yearUnknown} onChange={setYearUnknown} />
            {yearUnknown ? (
              <Pair>
                <Field label="Day">
                  <Input value={day} onChangeText={setDay} keyboardType="number-pad" maxLength={2} placeholder="14" />
                </Field>
                <Field label="Month (1 to 12)">
                  <Input value={month} onChangeText={setMonth} keyboardType="number-pad" maxLength={2} placeholder="3" />
                </Field>
              </Pair>
            ) : (
              <DateField label="Birthday" value={full} onChange={setFull} />
            )}
          </>
        ) : null}

        <Field label="Things to remember" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
        <Field label="Likes" optional>
          <Input value={likes} onChangeText={setLikes} maxLength={300} multiline />
        </Field>
        <Field label="Dislikes" optional>
          <Input value={dislikes} onChangeText={setDislikes} maxLength={300} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
