import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankItem } from '@/model'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'

const replies = ['invited', 'yes', 'no', 'maybe'] as const
type Reply = (typeof replies)[number]
const labels: Record<Reply, string> = { invited: 'Invited', yes: 'Yes', no: 'No', maybe: 'Maybe' }

// EVENT-06, EVENT-07 and EVENT-12 guest editor: name, party size, reply and table label. Nothing is sent and no contact details are kept.
export default function GuestForm() {
  const { id, occasion } = useLocalSearchParams<{ id?: string; occasion?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === 'guest')
  const [name, setName] = useState(existing?.name ?? '')
  const [size, setSize] = useState(String(existing?.quantity ?? 1))
  const [reply, setReply] = useState<Reply>((replies as readonly string[]).includes(existing?.status ?? '') ? (existing!.status as Reply) : 'invited')
  const [table, setTable] = useState(existing?.fields.table ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Guest' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Guest' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const refId = existing?.refId || occasion || ''

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit guest' : 'New guest' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the guest’s name.'
          if (!refId) return 'Open this from an occasion’s guest list.'
          if (!/^\d+$/.test(size.trim()) || Number(size) < 1 || Number(size) > 999) return 'Enter the party size as a whole number, 1 or more.'
          const base = existing ? stripMeta(existing) : blankItem('guest')
          await save(
            'item',
            {
              ...base,
              collection: 'guest',
              name: name.trim(),
              refId,
              status: reply,
              quantity: Number(size),
              fields: { ...base.fields, table: table.trim() },
              notes: notes.trim(),
            },
            existing?.id,
          )
          goBack()
          notify('Guest saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Guest removed')
          })
        }
        deleteLabel="Remove this guest?"
      >
        <Small>Only a name, party size, reply and table are kept. Nothing is sent to the guest. Do not enter phone numbers or emails.</Small>
        <Field label="Guest name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} />
        </Field>
        <Field label="Party size, including the guest">
          <Input value={size} onChangeText={setSize} keyboardType="number-pad" maxLength={3} />
        </Field>
        <Choices label="Reply you were given" options={replies} labels={labels} value={reply} onChange={setReply} />
        <Field label="Table label" optional>
          <Input value={table} onChangeText={setTable} maxLength={30} placeholder="Table 4" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
