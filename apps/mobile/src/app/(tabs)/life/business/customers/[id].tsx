import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { Linking, Text, View } from 'react-native'
import { longDate } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Tag } from '@/kit'
import { Action, ErrorState, ListGroup, LoadingState, NotFoundState, Row, Screen } from '@/ui'

// BIZ-04 and BIZ-15 read view. Call and Email only open the dialler or mail app. Nothing is sent from here.
export default function CustomerDetail() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { people, status, reload, notify } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Customer' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Customer' }} />
        <LoadingState rows={3} />
      </Screen>
    )
  const c = people.find((x) => x.id === id && x.kind === 'customer')
  if (!c)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Customer' }} />
        <NotFoundState what="person" onBack={() => router.back()} />
      </Screen>
    )

  const f = c.fields
  const isClient = f.type === 'client'
  const phone = f.phone ?? ''
  const email = f.email ?? ''
  const open = (url: string, what: string) => {
    Linking.openURL(url).catch(() => notify(`Could not open ${what}`))
  }
  const consentText = f.consent === 'yes' ? (f.consentOn ? `Yes, noted on ${longDate(f.consentOn)}` : 'Yes') : 'Not noted'

  return (
    <Screen>
      <Stack.Screen options={{ title: c.name || 'Customer' }} />
      <View style={{ gap: space.xs }}>
        <Text style={[type.cardTitle, { color: p.ink }]}>{c.name}</Text>
        <Text style={[type.small, { color: p.muted }]}>{[isClient ? 'Client' : 'Customer', f.business].filter(Boolean).join(' · ')}</Text>
      </View>

      <Action icon="edit" onPress={() => router.push(`/life/business/customers/edit?id=${c.id}` as Href)}>
        Edit
      </Action>
      {phone || email ? (
        <View style={{ flexDirection: 'row', gap: space.s }}>
          {phone ? (
            <Action secondary icon="phone" style={{ flex: 1 }} onPress={() => open(`tel:${phone.replace(/[^\d+]/g, '')}`, 'the dialler')}>
              Call
            </Action>
          ) : null}
          {email ? (
            <Action secondary style={{ flex: 1 }} onPress={() => open(`mailto:${email}`, 'your mail app')}>
              Email
            </Action>
          ) : null}
        </View>
      ) : null}

      <ListGroup>
        {phone ? <Row title="Phone" subtitle={phone} /> : null}
        {email ? <Row title="Email" subtitle={email} /> : null}
        {f.work ? <Row title={isClient ? 'Work I do for them' : 'What they usually buy'} subtitle={f.work} /> : null}
        {f.since ? <Row title="First worked together" subtitle={longDate(f.since)} /> : null}
        <Row title="They agreed I can keep their details" subtitle={consentText} />
      </ListGroup>

      {c.tags.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {c.tags.map((t) => (
            <Tag key={t} label={t} />
          ))}
        </View>
      ) : null}
      {c.notes ? <Text style={[type.body, { color: p.ink }]}>{c.notes}</Text> : null}
    </Screen>
  )
}
