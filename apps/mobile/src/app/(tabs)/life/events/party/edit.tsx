import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { encodeTasks, newTaskId, partyRoles, PARTY_KIND, tasksOf, type PartyTask } from '@/features/party'
import { blankPerson } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Checkbox, Chip, ErrorState, Field, FieldLabel, FormSheet, IconButton, Input, LoadingState, NotFoundState, PrivacyNote, Screen, TextAction } from '@/ui'

// EVENT-02 Party member editor. Stores name, role, phone, outfit notes and tasks on this phone only. Nothing is sent to the person.
export default function PartyEdit() {
  const params = useLocalSearchParams<{ occasion?: string; id?: string }>()
  const { status, reload, people, projects } = useStore()
  const existing = people.find((x) => x.id === params.id && x.kind === PARTY_KIND)
  const refId = existing?.fields.refId ?? params.occasion ?? ''
  const occasion = projects.find((x) => x.id === refId && x.kind === 'occasion')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Party member' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Party member' }} />
        <LoadingState rows={3} />
      </Screen>
    )
  if ((params.id && !existing) || !occasion)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Party member' }} />
        <NotFoundState what={existing || !params.id ? 'occasion' : 'person'} onBack={goBack} />
      </Screen>
    )
  return <PartyForm key={existing?.id ?? 'new'} occasionId={occasion.id} />
}

type Row = PartyTask & { key: number }

function PartyForm({ occasionId }: { occasionId: string }) {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, save, remove, notify } = useStore()
  const existing = people.find((x) => x.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [role, setRole] = useState(existing?.relation ?? '')
  const [phone, setPhone] = useState(existing?.fields.phone ?? '')
  const [outfit, setOutfit] = useState(existing?.fields.outfit ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const initial = existing ? tasksOf(existing) : []
  const nextKey = useRef(initial.length)
  const [tasks, setTasks] = useState<Row[]>(() => initial.map((t, key) => ({ ...t, key })))
  const update = (key: number, patch: Partial<Row>) => setTasks((all) => all.map((t) => (t.key === key ? { ...t, ...patch } : t)))

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit person' : 'Add person' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          const kept = tasks.filter((t) => t.text.trim()).map((t) => ({ id: t.id, text: t.text.trim(), done: t.done }))
          const data = existing ? stripMeta(existing) : blankPerson(PARTY_KIND)
          await save(
            'person',
            {
              ...data,
              kind: PARTY_KIND,
              name: name.trim(),
              relation: role.trim(),
              notes: notes.trim(),
              fields: { ...data.fields, refId: occasionId, phone: phone.trim(), outfit: outfit.trim(), tasks: encodeTasks(kept) },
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
            router.dismissTo(`/life/events/party?occasion=${occasionId}` as Href)
            notify('Person removed')
          })
        }
        deleteLabel="Remove this person and their tasks?"
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} />
        </Field>
        <View style={{ gap: space.s }}>
          <FieldLabel label="Role" optional />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            {partyRoles.map((r) => (
              <Chip key={r} label={r} selected={role === r} onPress={() => setRole(role === r ? '' : r)} />
            ))}
          </View>
          <Input value={role} onChangeText={setRole} maxLength={60} placeholder="Or type a role" accessibilityLabel="Role, free text" />
        </View>
        <Field label="Phone" optional>
          <Input value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" />
        </Field>
        <Field label="Outfit or size notes" optional>
          <Input value={outfit} onChangeText={setOutfit} maxLength={300} multiline />
        </Field>
        <View style={{ gap: space.xs }}>
          <FieldLabel label="Tasks" optional />
          {tasks.map((t, index) => (
            <View key={t.key} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
              <Checkbox checked={t.done} label={`Mark “${t.text || `task ${index + 1}`}” done`} onPress={() => update(t.key, { done: !t.done })} />
              <Input
                value={t.text}
                onChangeText={(text) => update(t.key, { text })}
                accessibilityLabel={`Task ${index + 1}`}
                maxLength={120}
                style={{ flex: 1 }}
                autoFocus={!t.text}
              />
              <IconButton icon="x" label={`Remove task ${index + 1}`} onPress={() => setTasks((all) => all.filter((e) => e.key !== t.key))} />
            </View>
          ))}
          {tasks.length < 30 && (
            <View style={{ alignItems: 'flex-start' }}>
              <TextAction icon="plus" onPress={() => setTasks((all) => [...all, { key: nextKey.current++, id: newTaskId(nextKey.current), text: '', done: false }])}>
                Add task
              </TextAction>
            </View>
          )}
        </View>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
        <PrivacyNote>Nothing is sent to this person and they cannot see their tasks. Only you can.</PrivacyNote>
      </FormSheet>
    </>
  )
}
