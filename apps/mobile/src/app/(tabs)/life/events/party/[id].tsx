import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { encodeTasks, progressText, PARTY_KIND, tasksOf } from '@/features/party'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Checkbox, EmptyLine, ErrorState, FormError, ListGroup, LoadingState, NotFoundState, PrivacyNote, Screen, Small } from '@/ui'

// EVENT-02 One person's tasks. Ticking saves on this phone. Calling opens the phone app; nothing is sent.
export default function PartyPerson() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { status, reload, people, projects, save } = useStore()
  const [problem, setProblem] = useState('')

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
  const person = people.find((x) => x.id === id && x.kind === PARTY_KIND)
  if (!person)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Party member' }} />
        <NotFoundState what="person" onBack={goBack} />
      </Screen>
    )

  const tasks = tasksOf(person)
  const occasion = projects.find((x) => x.id === person.fields.refId)
  const phone = person.fields.phone?.trim() ?? ''

  async function toggle(taskId: string) {
    if (!person) return
    setProblem('')
    const next = tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t))
    try {
      await save('person', { ...stripMeta(person), fields: { ...person.fields, tasks: encodeTasks(next) } }, person.id)
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'Couldn’t save. Try again.')
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: person.name }} />
      <View style={{ gap: space.xs }}>
        <Text style={[type.cardTitle, { color: p.ink }]}>{person.name}</Text>
        <Small>{[person.relation, occasion?.title].filter(Boolean).join(' · ') || 'Party member'}</Small>
        {person.fields.outfit ? <Small>{`Outfit and size: ${person.fields.outfit}`}</Small> : null}
        {person.notes ? <Small>{person.notes}</Small> : null}
      </View>
      <View style={{ gap: space.s }}>
        {phone ? (
          <Action
            icon="phone"
            onPress={() => {
              Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`).catch(() => setProblem('Couldn’t open the phone app.'))
            }}
          >
            {`Call ${phone}`}
          </Action>
        ) : null}
        <Action secondary icon="edit" onPress={() => router.push(`/life/events/party/edit?id=${person.id}&occasion=${person.fields.refId ?? ''}` as Href)}>
          Edit
        </Action>
      </View>
      <FormError message={problem} />
      <View style={{ gap: space.xs }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>Tasks</Text>
        <Small>{progressText(tasks)}</Small>
      </View>
      {tasks.length ? (
        <ListGroup>
          {tasks.map((t) => (
            <View key={t.id} style={{ flexDirection: 'row', alignItems: 'center', paddingRight: space.l }}>
              <Checkbox checked={t.done} label={`Mark “${t.text}” ${t.done ? 'not done' : 'done'}`} onPress={() => void toggle(t.id)} />
              <Text style={[type.rowTitle, { flex: 1, paddingVertical: space.s, color: t.done ? p.muted : p.ink }, t.done && { textDecorationLine: 'line-through' }]}>{t.text}</Text>
            </View>
          ))}
        </ListGroup>
      ) : (
        <EmptyLine>No tasks yet. Choose Edit to add what this person is doing. Nothing is filled in for you.</EmptyLine>
      )}
      <PrivacyNote>Nothing is sent to this person and they cannot see their tasks.</PrivacyNote>
    </Screen>
  )
}
