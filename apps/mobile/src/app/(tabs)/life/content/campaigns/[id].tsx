import { formatMoney } from '@her-space/domain'
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { campaignCollection, deliverablesOf, isOverdue, paymentText, stageLabels, stageOf } from '@/features/campaigns'
import { goBack, stripMeta } from '@/hooks'
import { longDate, todayKey } from '@/model'
import { cancelReminder } from '@/reminders'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Checkbox, ErrorState, ListGroup, LoadingState, NotFoundState, Screen, Small } from '@/ui'

// CONTENT-06, CONTENT-09, CONTENT-10 Collaboration view. Shows what you entered and compares today with your dates. Nothing is sent or requested.
export default function CampaignDetail() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Collaboration' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Collaboration' }} />
        <LoadingState rows={3} />
      </Screen>
    )
  const c = items.find((i) => i.id === id && i.collection === campaignCollection)
  if (!c)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Collaboration' }} />
        <NotFoundState what="collaboration" onBack={goBack} />
      </Screen>
    )

  const today = todayKey()
  const list = deliverablesOf(items, c.id)
  const pay = paymentText(c, today)
  const fee = c.amountMinor !== null ? formatMoney({ amountMinor: c.amountMinor, currency: c.currency }) : 'No fee entered'

  return (
    <Screen>
      <Stack.Screen options={{ title: c.name || 'Collaboration' }} />
      <View style={{ gap: space.xs }}>
        <Text style={[type.cardTitle, { color: p.ink }]}>{c.name}</Text>
        <Small>{[stageLabels[stageOf(c)], c.fields.contact].filter(Boolean).join(' · ')}</Small>
      </View>

      <View style={{ gap: space.xs }}>
        <Text style={[type.small, { color: p.muted }]}>Agreed fee</Text>
        <Text style={[type.rowTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{fee}</Text>
        <Text style={[type.small, { color: isOverdue(c, today) ? p.danger : p.muted }]}>{pay || 'No payment date entered'}</Text>
      </View>

      {c.notes ? <Small>{c.notes}</Small> : null}

      <Action icon="edit" onPress={() => router.push(`/life/content/campaigns/edit?id=${c.id}` as Href)}>
        Edit
      </Action>

      <View style={{ gap: space.s }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>Deliverables</Text>
        {list.length ? (
          <ListGroup>
            {list.map((d) => (
              <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: space.m }}>
                <Checkbox
                  checked={d.done}
                  label={`${d.name}, ${d.done ? 'done' : 'not done'}`}
                  onPress={async () => {
                    const done = !d.done
                    await save('item', { ...stripMeta(d), done }, d.id)
                    if (done) await cancelReminder(d.id)
                  }}
                />
                <View style={{ flex: 1, paddingVertical: space.s }}>
                  <Text
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${d.name}`}
                    onPress={() => router.push(`/life/content/campaigns/deliverable?campaign=${c.id}&id=${d.id}` as Href)}
                    style={[type.rowTitle, { color: p.ink, textDecorationLine: d.done ? 'line-through' : 'none', minHeight: 24 }]}
                  >
                    {d.name || 'Untitled deliverable'}
                  </Text>
                  <Text style={[type.small, { color: p.muted }]}>{d.date ? `Due ${longDate(d.date)}` : 'No date'}</Text>
                </View>
              </View>
            ))}
          </ListGroup>
        ) : (
          <Small>No deliverables yet. Add each thing that is due, such as a post or a draft, with its date. Nothing is filled in for you.</Small>
        )}
        <Action icon="plus" onPress={() => router.push(`/life/content/campaigns/deliverable?campaign=${c.id}` as Href)}>
          Add deliverable
        </Action>
      </View>
    </Screen>
  )
}
