import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { isHttpsUrl, wishPriorities, type WishPriority } from '@/model'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, Choices, ErrorState, Field, FormError, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

const priorityLabels: Record<WishPriority, string> = { low: 'Low', medium: 'Medium', high: 'High' }

// LIFE-03 wish editor. Links must be https so they open safely. Nothing is bought or checked for you.
export default function LifeWishForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { lifeWishes, status, reload, save, remove, notify } = useStore()
  const existing = lifeWishes.find((w) => w.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [list, setList] = useState(existing?.list ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [priority, setPriority] = useState<WishPriority>(existing?.priority ?? 'medium')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [got, setGot] = useState(existing?.got ?? false)
  const [actionError, setActionError] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Wish' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Wish' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  // Names already in use, offered as one tap so spelling stays the same across items.
  const knownLists = [...new Set(lifeWishes.map((w) => w.list.trim()).filter(Boolean))].filter((n) => n !== list.trim())

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit wish' : 'New wish' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          const url = link.trim()
          if (url && !isHttpsUrl(url)) return 'Links need to start with https:// so they open safely.'
          await save(
            'lifeWish',
            { name: name.trim(), list: list.trim(), link: url, priority, notes: notes.trim(), got },
            existing?.id,
          )
          goBack()
          notify('Wish saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('lifeWish', existing.id)
            goBack()
            notify('Wish removed')
          })
        }
        deleteLabel="Remove this wish?"
        extra={
          existing ? (
            <View style={{ gap: space.s }}>
              <FormError message={actionError} />
              {existing.link ? (
                <Action secondary icon="link" onPress={() => void Linking.openURL(existing.link).catch(() => setActionError('Couldn’t open that link.'))}>
                  Open link
                </Action>
              ) : null}
              <Action
                secondary
                icon="check"
                onPress={() =>
                  void save('lifeWish', { ...stripMeta(existing), got: !existing.got }, existing.id)
                    .then(() => {
                      goBack()
                      notify(existing.got ? 'Moved back to wanted' : 'Marked as got')
                    })
                    .catch((cause) => setActionError(errorText(cause)))
                }
              >
                {existing.got ? 'Mark as not got' : 'Mark as got'}
              </Action>
            </View>
          ) : null
        }
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Reading lamp" />
        </Field>
        <Field label="List" optional>
          <Input value={list} onChangeText={setList} maxLength={40} placeholder="Home" />
        </Field>
        {knownLists.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {knownLists.map((n) => (
              <Chip key={n} label={n} selected={false} onPress={() => setList(n)} />
            ))}
          </View>
        ) : null}
        <Field label="Link" optional>
          <Input value={link} onChangeText={setLink} maxLength={500} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <Choices label="Priority" options={wishPriorities} labels={priorityLabels} value={priority} onChange={setPriority} />
        <SwitchField label="Got it" value={got} onChange={setGot} detail="Moves it out of the wanted list" />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        {!link.trim() ? <Small>Add a link if you want to open the item later.</Small> : null}
      </FormSheet>
    </>
  )
}
