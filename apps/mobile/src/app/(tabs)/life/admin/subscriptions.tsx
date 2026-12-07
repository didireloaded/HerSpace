import { addMoney, formatMoney, type CurrencyCode } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { billingLabels, daysBetween, isDateKey, relativeDay, todayKey, yearlyAmount, type Subscription } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// LIFE-11 Subscription renewal manager. Manual records only: nothing is connected, read or cancelled for you.
export default function Subscriptions() {
  const p = usePalette()
  const { status, reload, subscriptions } = useStore()
  const [cancelled, setCancelled] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Subscriptions' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Subscriptions' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const active = subscriptions.filter((s) => s.status === 'active')
  const stopped = subscriptions.filter((s) => s.status === 'cancelled')
  const list = (cancelled ? stopped : active).slice().sort(byRenewal)
  const yearly = yearlyText(active)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Subscriptions' }} />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Active" count={active.length} selected={!cancelled} onPress={() => setCancelled(false)} />
        <StatusChip label="Stopped" count={stopped.length} selected={cancelled} onPress={() => setCancelled(true)} />
      </View>

      {!cancelled && yearly ? (
        <View style={{ gap: space.xs }}>
          <Text style={[type.small, { color: p.muted }]}>Yearly total of the amounts you entered</Text>
          <Text style={[type.cardTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{yearly}</Text>
        </View>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/admin/subscription' as Href)}>
        Add subscription
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((s) => (
            <Row
              key={s.id}
              icon="repeat"
              title={s.name || 'Untitled subscription'}
              subtitle={rowSubtitle(s, today)}
              onPress={() => router.push(`/life/admin/subscription?id=${s.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{cancelled ? 'Nothing stopped' : 'No subscriptions yet'}</Text>
          <Small>
            {cancelled
              ? 'Subscriptions you mark as stopped stay here for reference.'
              : 'Add what you pay for each period. Nothing is picked up from your accounts.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function byRenewal(a: Subscription, b: Subscription) {
  const da = isDateKey(a.nextRenewal) ? a.nextRenewal : '9999-12-31'
  const db = isDateKey(b.nextRenewal) ? b.nextRenewal : '9999-12-31'
  return da.localeCompare(db) || a.name.localeCompare(b.name)
}

function rowSubtitle(s: Subscription, today: string) {
  const amount = s.amount === null ? 'No amount entered' : formatMoney({ amountMinor: s.amount, currency: s.currency })
  const renews = isDateKey(s.nextRenewal) ? `renews ${relativeDay(s.nextRenewal, today)}` : 'no renewal date'
  const overdue = isDateKey(s.nextRenewal) && daysBetween(today, s.nextRenewal) < 0 ? ' (date passed)' : ''
  return [billingLabels[s.cycle], amount, `${renews}${overdue}`].join(' · ')
}

// Exact integer totals per currency, using each period's yearly multiple. Subscriptions without an amount are left out.
function yearlyText(active: Subscription[]) {
  const totals = new Map<CurrencyCode, number>()
  for (const s of active) {
    if (s.amount === null) continue
    const sum = addMoney({ amountMinor: totals.get(s.currency) ?? 0, currency: s.currency }, { amountMinor: yearlyAmount(s.amount, s.cycle), currency: s.currency })
    totals.set(s.currency, sum.amountMinor)
  }
  return [...totals].map(([currency, amountMinor]) => formatMoney({ amountMinor, currency })).join(' and ')
}
