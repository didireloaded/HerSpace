import { Stack, router, type Href } from 'expo-router'
import { Linking, Text, View } from 'react-native'
import { bloodTypes, cardHasContent, dialNumber, emergencyKey, parseCard } from '@/features/emergency-card'
import { longDate, isDateKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, ErrorState, LoadingState, Notice, Screen, Small } from '@/ui'
import { Card } from '@/kit'

// SAFE-05 Emergency personal information card: a read view of what she typed, to show someone else.
// It does not send anything, does not appear on the lock screen and stores no ID or passport numbers.
export default function EmergencyCardView() {
  const { status, reload, profile, notify } = useStore()
  const p = usePalette()
  const title = <Stack.Screen options={{ title: 'Emergency card' }} />

  if (status.state === 'error')
    return (
      <Screen>
        {title}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {title}
        <LoadingState rows={3} />
      </Screen>
    )

  const card = parseCard(profile.extras[emergencyKey])
  const edit = () => router.push('/life/safety/card/edit' as Href)
  const call = (phone: string) => {
    Linking.openURL(`tel:${dialNumber(phone)}`).catch(() => notify('This phone could not open the dialler'))
  }

  const privacy = (
    <Notice icon="lock" title="Where this card shows">
      This card is only visible inside the app when your phone is unlocked. It does not appear on the lock screen. For a card that
      shows on the lock screen, also fill in Medical ID in your phone’s own Health app. Nothing here is sent to your contacts or to
      any service.
    </Notice>
  )

  if (!cardHasContent(card))
    return (
      <Screen>
        {title}
        <Empty
          icon="shield"
          title="Nothing filled in yet"
          text="Add the details you would want someone to see in an emergency. Every field is optional and nothing is filled in for you."
        >
          <Action icon="edit" onPress={edit}>
            Fill in your card
          </Action>
        </Empty>
        {privacy}
      </Screen>
    )

  const blood = bloodTypes.find((b) => b === card.bloodType) ?? card.bloodType
  const facts: { label: string; value: string }[] = [
    { label: 'Name', value: card.name },
    { label: 'Blood type', value: blood },
    { label: 'Medical conditions', value: card.conditions },
    { label: 'Medicines', value: card.medicines },
    { label: 'Allergies', value: card.allergies },
    { label: 'Notes', value: card.notes },
  ].filter((f) => f.value.trim() !== '')
  const contacts = [
    { name: card.contact1Name, phone: card.contact1Phone },
    { name: card.contact2Name, phone: card.contact2Phone },
  ].filter((c) => c.name.trim() !== '' || c.phone.trim() !== '')

  return (
    <Screen>
      {title}
      {facts.length > 0 ? (
        <Card style={{ gap: space.l }}>
          {facts.map((f) => (
            <View key={f.label} style={{ gap: 2 }}>
              <Text style={[type.label, { color: p.muted }]}>{f.label}</Text>
              <Text style={{ color: p.ink, fontSize: 24, lineHeight: 30, fontWeight: '600' }}>{f.value}</Text>
            </View>
          ))}
        </Card>
      ) : null}
      {contacts.length > 0 ? (
        <View style={{ gap: space.m }}>
          <Text style={[type.section, { color: p.ink }]}>Emergency contacts</Text>
          {contacts.map((c, i) => {
            const dial = dialNumber(c.phone)
            return (
              <Card key={i} style={{ gap: space.m }}>
                {c.name.trim() ? <Text style={{ color: p.ink, fontSize: 24, lineHeight: 30, fontWeight: '600' }}>{c.name}</Text> : null}
                {c.phone.trim() ? <Text style={{ color: p.ink, fontSize: 24, lineHeight: 30 }}>{c.phone}</Text> : null}
                {dial ? (
                  <Action icon="phone" onPress={() => call(c.phone)}>
                    {c.name.trim() ? `Call ${c.name.trim()}` : 'Call'}
                  </Action>
                ) : null}
              </Card>
            )
          })}
        </View>
      ) : null}
      {isDateKey(card.updatedOn) ? <Small>{`Last updated ${longDate(card.updatedOn)}`}</Small> : null}
      <Action secondary icon="edit" onPress={edit}>
        Edit card
      </Action>
      {privacy}
    </Screen>
  )
}
