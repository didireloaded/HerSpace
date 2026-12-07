import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { Linking, Text, View } from 'react-native'
import { goBack } from '@/hooks'
import { Card, Tag } from '@/kit'
import { isDateKey, longDate } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, LoadingState, NotFoundState, PrivacyNote, Screen, Small } from '@/ui'

// CAREER-07 contact detail. Email and Call only open the phone's own mail app or dialler. Nothing is sent by Her Space.
export default function ContactDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const p = usePalette()
  const { status, reload, people, notify } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <LoadingState rows={3} />
      </Screen>
    )
  const c = people.find((x) => x.id === id && x.kind === 'professional')
  if (!c)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Contact' }} />
        <NotFoundState what="contact" onBack={goBack} />
      </Screen>
    )

  const email = c.fields.email?.trim() ?? ''
  const phone = c.fields.phone?.trim() ?? ''
  const open = (url: string) => Linking.openURL(url).catch(() => notify('Could not open that on this phone'))
  const date = (v?: string) => (v && isDateKey(v) ? longDate(v) : '')
  const details: [string, string][] = [
    ['Company', c.fields.company ?? ''],
    ['Where we met', c.fields.met ?? ''],
    ['When we met', date(c.fields.metOn)],
    ['Email', email],
    ['Phone', phone],
    ['Last spoke', date(c.fields.lastSpoke)],
  ]
  const shown = details.filter(([, v]) => v)

  return (
    <Screen>
      <Stack.Screen options={{ title: c.name || 'Contact' }} />
      <View style={{ gap: space.xs }}>
        <Text accessibilityRole="header" style={[type.section, { color: p.ink, fontWeight: '500' }]}>
          {c.name}
        </Text>
        {c.relation ? <Small>{c.relation}</Small> : null}
      </View>

      {c.tags.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {c.tags.map((t) => (
            <Tag key={t} icon="tag" label={t} />
          ))}
        </View>
      ) : null}

      {shown.length ? (
        <Card style={{ gap: space.m }}>
          {shown.map(([label, value]) => (
            <View key={label} style={{ gap: 2 }}>
              <Small>{label}</Small>
              <Text style={[type.body, { color: p.ink }]} selectable>
                {value}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      {c.notes ? (
        <Card style={{ gap: space.s }}>
          <Small>Notes</Small>
          <Text style={[type.body, { color: p.ink }]} selectable>
            {c.notes}
          </Text>
        </Card>
      ) : null}

      <Action icon="edit" onPress={() => router.push(`/life/work/contacts/edit?id=${c.id}` as Href)}>
        Edit
      </Action>
      {email ? (
        <Action icon="inbox" secondary onPress={() => open(`mailto:${email}`)}>
          Email
        </Action>
      ) : null}
      {phone ? (
        <Action icon="phone" secondary onPress={() => open(`tel:${phone.replace(/[^\d+]/g, '')}`)}>
          Call
        </Action>
      ) : null}
      <PrivacyNote>Email and Call open your phone’s own apps. Nothing is sent from Her Space.</PrivacyNote>
    </Screen>
  )
}
