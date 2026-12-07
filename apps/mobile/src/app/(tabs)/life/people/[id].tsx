import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { goBack } from '@/hooks'
import { relativeDay, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, LoadingState, NotFoundState, PrivacyNote, Screen } from '@/ui'
import { birthdayText, nextBirthday, readBirthday } from './birthdays'

// SOCIAL-01/02 Read view of one person. Shows only what you saved. No scores, no nudges.
export default function PersonView() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, status, reload } = useStore()
  const person = people.find((x) => x.id === id && x.kind === 'friend')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Person' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Person' }} />
        <LoadingState rows={3} />
      </Screen>
    )
  if (!person)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Person' }} />
        <NotFoundState what="person" onBack={goBack} />
      </Screen>
    )

  const b = readBirthday(person.birthday)
  const today = todayKey()
  const next = b ? nextBirthday(b, today) : null
  const likes = person.fields.likes ?? ''
  const dislikes = person.fields.dislikes ?? ''

  const block = (label: string, value: string) =>
    value ? (
      <View style={{ gap: space.xs }}>
        <Text accessibilityRole="header" style={[type.small, { color: p.muted }]}>
          {label}
        </Text>
        <Text style={[type.body, { color: p.ink }]}>{value}</Text>
      </View>
    ) : null

  return (
    <Screen>
      <Stack.Screen options={{ title: person.name || 'Person' }} />
      <View style={{ gap: space.xs }}>
        <Text style={[type.cardTitle, { color: p.ink }]}>{person.name || 'Unnamed'}</Text>
        {person.relation ? <Text style={[type.body, { color: p.muted }]}>{person.relation}</Text> : null}
      </View>
      {b && next ? (
        <View style={{ gap: space.xs }}>
          <Text accessibilityRole="header" style={[type.small, { color: p.muted }]}>
            Birthday
          </Text>
          <Text style={[type.body, { color: p.ink }]}>{birthdayText(b)}</Text>
          <Text style={[type.body, { color: p.ink }]}>
            Next: {relativeDay(next.date, today)}
            {next.turning !== null ? `, turning ${next.turning}` : ''}
          </Text>
        </View>
      ) : null}
      {block('Things to remember', person.notes)}
      {block('Likes', likes)}
      {block('Dislikes', dislikes)}
      {!b && !person.notes && !likes && !dislikes ? (
        <Text style={[type.body, { color: p.muted }]}>Nothing saved yet. Use Edit to add a birthday or notes.</Text>
      ) : null}
      <Action icon="edit" onPress={() => router.push(`/life/people/edit?id=${person.id}` as Href)}>
        Edit
      </Action>
      <PrivacyNote>Private notes. They stay on this phone.</PrivacyNote>
    </Screen>
  )
}
