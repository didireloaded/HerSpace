import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { budgetFor, costsFor, groupByCategory, leftOfBudget, paidOf, plannedOf, totalsByCurrency } from '@/features/event-budget'
import { isDateKey, longDate, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, SectionHead, Small } from '@/ui'

// EVENT-08 Event budget planner. Shows only amounts she typed and exact sums of them. No suggested budgets, and no payment is made or tracked with a bank.
export default function EventBudget() {
  const p = usePalette()
  const { status, reload, projects, items } = useStore()
  const [picked, setPicked] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Event budget' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Event budget' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const occasions = projects.filter((o) => o.kind === 'occasion' && !o.archived)
  if (!occasions.length)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Event budget' }} />
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No occasions yet</Text>
          <Small>Add an occasion first, then come back to plan what it costs. Nothing is filled in for you.</Small>
        </View>
      </Screen>
    )

  const occasion = occasions.find((o) => o.id === picked) ?? occasions[0]!
  const costs = costsFor(items, occasion.id)
  const budget = budgetFor(items, occasion.id)
  const hasBudget = !!budget && budget.amountMinor !== null
  const totals = totalsByCurrency(costs)
  const main = hasBudget ? totals.find((t) => t.currency === budget.currency) ?? { currency: budget.currency, planned: 0, paid: 0 } : null
  const others = totals.filter((t) => !main || t.currency !== main.currency)
  const left = main && hasBudget ? leftOfBudget(budget.amountMinor ?? 0, main.planned) : 0
  const fmt = (amountMinor: number, currency: Item['currency']) => formatMoney({ amountMinor, currency })
  const groups = groupByCategory(costs)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Event budget' }} />
      {occasions.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {occasions.map((o) => (
            <StatusChip key={o.id} label={o.title || 'Untitled'} selected={o.id === occasion.id} onPress={() => setPicked(o.id)} />
          ))}
        </View>
      ) : (
        <Text style={[type.cardTitle, { color: p.ink }]}>{occasion.title || 'Untitled occasion'}</Text>
      )}

      <View style={{ gap: space.s }}>
        <SectionHead title="Budget" />
        {main && hasBudget ? (
          <View style={{ gap: space.xs }}>
            <Line label="Your budget" value={fmt(budget.amountMinor ?? 0, budget.currency)} />
            <Line label="Total planned" value={fmt(main.planned, main.currency)} />
            <Line label="Total paid" value={fmt(main.paid, main.currency)} />
            <Line
              label={left >= 0 ? 'Left of your budget' : 'Over your budget by'}
              value={fmt(Math.abs(left), main.currency)}
              strong
            />
          </View>
        ) : (
          <Small>No budget set for this occasion. Totals below are only the costs you have entered.</Small>
        )}
        {others.map((t) => (
          <View key={t.currency} style={{ gap: space.xs }}>
            <Small>{main ? `In ${t.currency}, listed separately and not added to your budget` : `In ${t.currency}`}</Small>
            <Line label="Total planned" value={fmt(t.planned, t.currency)} />
            <Line label="Total paid" value={fmt(t.paid, t.currency)} />
          </View>
        ))}
        <Action icon="edit" onPress={() => router.push(`/life/events/budget/total?occasion=${occasion.id}` as Href)}>
          {hasBudget ? 'Change budget' : 'Set budget'}
        </Action>
      </View>

      <Action icon="plus" onPress={() => router.push(`/life/events/budget/edit?occasion=${occasion.id}` as Href)}>
        Add cost
      </Action>

      {groups.length ? (
        groups.map((g) => (
          <View key={g.category} style={{ gap: space.s }}>
            <SectionHead title={g.category} />
            <ListGroup>
              {g.lines.map((c) => (
                <Row
                  key={c.id}
                  icon="tag"
                  title={c.name || 'Untitled cost'}
                  subtitle={[
                    `Planned ${fmt(plannedOf(c), c.currency)}`,
                    `Paid ${fmt(paidOf(c), c.currency)}`,
                    isDateKey(c.until) ? `due ${longDate(c.until)}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  onPress={() => router.push(`/life/events/budget/edit?occasion=${occasion.id}&id=${c.id}` as Href)}
                />
              ))}
            </ListGroup>
          </View>
        ))
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No costs yet</Text>
          <Small>Add each cost with what you plan to spend and what you have paid. Nothing is filled in for you.</Small>
        </View>
      )}
    </Screen>
  )
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const p = usePalette()
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.m }}>
      <Text style={[strong ? type.rowTitle : type.body, { color: p.ink, flexShrink: 1 }]}>{label}</Text>
      <Text style={[strong ? type.rowTitle : type.body, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{value}</Text>
    </View>
  )
}
