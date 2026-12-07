import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { isFuture, MILESTONE } from '@/features/milestones'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankItem, isDateKey, longDate, peopleOf, todayKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'

// SOCIAL-06 milestone editor. Title and date are typed in, photo is optional. Stored on this phone only, with no reminder.
export default function MilestoneForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, people, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === MILESTONE)
  const [name, setName] = useState(existing?.name ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [personId, setPersonId] = useState(existing?.personId ?? '')
  const [photo, setPhoto] = useState(existing?.photo ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const title = existing ? 'Edit milestone' : 'New milestone'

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
        <Stack.Screen options={{ title: 'Milestone' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const friends = peopleOf(people, 'friend')

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a title for the milestone.'
          if (!isDateKey(date)) return 'Pick the date it happened.'
          if (isFuture(date, todayKey())) return 'The date can’t be in the future.'

          let kept = photo
          if (photo && photo !== existing?.photo) kept = keepFile(photo, existing?.id ?? 'milestone', 'items')
          if (existing?.photo && existing.photo !== kept) discardPhoto(existing.photo)

          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(MILESTONE)),
              collection: MILESTONE,
              name: name.trim(),
              date,
              personId: friends.some((f) => f.id === personId) ? personId : '',
              photo: kept,
              notes: notes.trim(),
            },
            existing?.id,
          )
          goBack()
          notify('Milestone saved')
        }}
        onDelete={
          existing &&
          (async () => {
            discardPhoto(existing.photo)
            await remove('item', existing.id)
            goBack()
            notify('Milestone removed')
          })
        }
        deleteLabel="Remove this milestone and its photo?"
      >
        <Field label="Title">
          <Input value={name} onChangeText={setName} maxLength={120} autoFocus={!existing} />
        </Field>
        <DateField label="Date" value={date} onChange={setDate} />
        {date && isDateKey(date) ? <Small>{longDate(date)}</Small> : null}
        <Field label="Person" optional>
          {friends.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {friends.map((f) => (
                <Chip key={f.id} label={f.name || 'Unnamed'} selected={personId === f.id} onPress={() => setPersonId(personId === f.id ? '' : f.id)} />
              ))}
            </View>
          ) : (
            <Small>No friends added yet. Add them in People, then link a milestone to them.</Small>
          )}
        </Field>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} hint="Your own photo. It stays on this phone." />
        <Field label="A few words" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
