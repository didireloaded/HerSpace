import { addMoney, formatMoney, type CurrencyCode } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { daysBetween, isDateKey, itemsIn, relativeDay, todayKey, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small } from '@/ui'

// SHOP-10 Gift card balance tracker. Balances are only what you type; nothing is checked with a shop and no card numbers are kept.
export default function GiftCards() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [usedUp, setUsedUp] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift cards' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Gift cards' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const cards = itemsIn(items, 'giftcard')
  const active = cards.filter((c) => !c.done)
  const finished = cards.filter((c) => c.done)
  const list = (usedUp ? finished : active).slice().sort(byExpiry)
  const totals = totalsText(active)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Gift cards' }} />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Active" count={active.length} selected={!usedUp} onPress={() => setUsedUp(false)} />
        <StatusChip label="Used up" count={finished.length} selected={usedUp} onPress={() => setUsedUp(true)} />
      </View>

      {!usedUp && totals ? (
        <View style={{ gap: space.xs }}>
          <Text style={[type.small, { color: p.muted }]}>Left on active cards, from the balances you entered</Text>
          <Text style={[type.cardTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{totals}</Text>
        </View>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/money/giftcards/edit' as Href)}>
        Add gift card
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((c) => (
            <Row
              key={c.id}
              icon="tag"
              title={c.name || 'Untitled card'}
              subtitle={rowSubtitle(c, today)}
              onPress={() => router.push(`/life/money/giftcards/edit?id=${c.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{usedUp ? 'Nothing used up' : 'No gift cards yet'}</Text>
          <Small>
            {usedUp
              ? 'Cards you mark as used up stay here for reference.'
              : 'Add a card with the shop and what is left on it. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
      <PrivacyNote>Balances are what you type. Nothing is checked with a shop.</PrivacyNote>
    </Screen>
  )
}

function byExpiry(a: Item, b: Item) {
  const da = isDateKey(a.until) ? a.until : '9999-12-31'
  const db = isDateKey(b.until) ? b.until : '9999-12-31'
  return da.localeCompare(db) || a.name.localeCompare(b.name)
}

function rowSubtitle(c: Item, today: string) {
  const left = c.amountMinor === null ? 'No balance entered' : `${formatMoney({ amountMinor: c.amountMinor, currency: c.currency })} left`
  if (!isDateKey(c.until)) return left
  const passed = daysBetween(today, c.until) < 0
  return `${left} · ${passed ? 'expired' : 'expires'} ${relativeDay(c.until, today)}`
}

// Exact integer sums kept apart per currency. Cards without a balance are left out.
function totalsText(active: Item[]) {
  const totals = new Map<CurrencyCode, number>()
  for (const c of active) {
    if (c.amountMinor === null) continue
    const sum = addMoney({ amountMinor: totals.get(c.currency) ?? 0, currency: c.currency }, { amountMinor: c.amountMinor, currency: c.currency })
    totals.set(c.currency, sum.amountMinor)
  }
  return [...totals].map(([currency, amountMinor]) => formatMoney({ amountMinor, currency })).join(' and ')
}
