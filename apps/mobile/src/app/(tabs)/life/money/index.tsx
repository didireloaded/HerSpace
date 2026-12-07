import { budgetStatus, deadlineItems, spentInMonth, upcomingDeadlines, type DeadlineLine } from '@her-space/domain/src/budget.ts'
import { formatMoney, money, type CurrencyCode } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Bar, Card, LinkText, SectionTitle } from '@/kit'
import { dateLabel, plural, purchaseScopeLabels, todayKey, type PurchaseScope } from '@/model'
import { useStore } from '@/store'
import { space, usePalette } from '@/theme'
import { Action, ErrorState, LoadingState, ListGroup, Notice, Row, Screen, Segmented, Small } from '@/ui'

// Money and shopping hub. Totals come only from purchases entered by hand. Nothing is read from a bank.
export default function MoneyHub() {
  const p = usePalette()
  const { status, reload, purchases, shoppingBudgets, items } = useStore()
  const [scope, setScope] = useState<PurchaseScope>('personal')

  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Money and shopping' }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Money and shopping' }} />
        <ErrorState message="Your money records couldn’t be loaded." onRetry={reload} />
      </Screen>
    )

  const today = todayKey()
  const month = today.slice(0, 7)
  const lines: DeadlineLine[] = purchases.map((x) => ({ id: x.id, name: x.item, returnBy: x.returnBy, warrantyUntil: x.warrantyUntil }))
  const budget = shoppingBudgets.find((b) => b.scope === scope)
  const spent = spentInMonth(purchases, month, scope)
  const budgetResult = spent.ok && budget ? budgetStatus(budget.limitMinor, budget.currency, spent) : null
  const dueSoon = upcomingDeadlines(lines, today)
  const openReturns = deadlineItems(lines, today, 'return').filter((x) => x.state !== 'passed').length
  const openWarranties = deadlineItems(lines, today, 'warranty').filter((x) => x.state !== 'passed').length
  const shownCurrency = (spent.ok && spent.currency ? spent.currency : (budget?.currency ?? 'NAD')) as CurrencyCode

  const waiting = items.filter((x) => x.collection === 'waiting' && !x.status).length
  const giftCards = items.filter((x) => x.collection === 'giftcard' && !x.done).length
  const programmes = items.filter((x) => x.collection === 'programme').length

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Money and shopping' }} />
      <Segmented
        label="Scope"
        options={[
          { value: 'personal', label: purchaseScopeLabels.personal },
          { value: 'business', label: purchaseScopeLabels.business },
        ]}
        value={scope}
        onChange={setScope}
      />

      <Card label={`${purchaseScopeLabels[scope]} spending this month`} style={{ gap: space.m }}>
        <Small>This month</Small>
        {spent.ok ? (
          <>
            <Text style={{ fontSize: 32, lineHeight: 36, fontWeight: '500', color: p.ink, fontVariant: ['tabular-nums'] }}>
              {formatMoney(money(spent.totalMinor, shownCurrency))}
            </Text>
            <Small>{spent.count ? `${plural(spent.count, 'purchase')} logged` : 'Nothing logged this month'}</Small>
          </>
        ) : (
          <Notice title="Can’t total this month">
            Purchases here use more than one currency, or one has a bad amount or date. Open each purchase to check it.
          </Notice>
        )}

        {spent.ok && budget && budgetResult ? (
          budgetResult.ok ? (
            <View style={{ gap: space.s }}>
              <Bar value={budgetResult.percentUsed / 100} />
              <Small>{budgetLine(budgetResult.state, budgetResult.remainingMinor, budget.limitMinor, budget.currency)}</Small>
            </View>
          ) : (
            <Notice title="Budget can’t be compared">Purchases this month are in a different currency from this budget.</Notice>
          )
        ) : spent.ok ? (
          <LinkText onPress={() => router.push({ pathname: '/life/money/budget', params: { scope } } as unknown as Href)}>
            Set a monthly budget
          </LinkText>
        ) : null}
      </Card>

      <View style={{ gap: space.s }}>
        <SectionTitle title="Due soon" />
        {dueSoon.length ? (
          <ListGroup>
            {dueSoon.map((item) => (
              <Row
                key={`${item.kind}-${item.id}`}
                icon={item.kind === 'return' ? 'clock' : 'shield'}
                title={item.name}
                subtitle={`${item.kind === 'return' ? 'Return by' : 'Warranty ends'} ${dateLabel(item.date, { day: 'numeric', month: 'short' })}, ${daysText(item.daysLeft)}`}
                onPress={() => router.push({ pathname: '/life/money/purchase', params: { id: item.id } } as unknown as Href)}
              />
            ))}
          </ListGroup>
        ) : (
          <Small>Nothing due in the next 7 days</Small>
        )}
      </View>

      <View style={{ gap: space.s }}>
        <SectionTitle title="Records" />
        <ListGroup>
          <Row
            icon="bag"
            title="Purchases"
            subtitle={`${plural(purchases.length, 'purchase')} recorded`}
            onPress={() => router.push('/life/money/purchases' as Href)}
          />
          <Row
            icon="clock"
            title="Return deadlines"
            subtitle={openReturns ? plural(openReturns, 'open date') : 'None open'}
            onPress={() => router.push({ pathname: '/life/money/deadlines', params: { kind: 'return' } } as unknown as Href)}
          />
          <Row
            icon="shield"
            title="Warranties"
            subtitle={openWarranties ? plural(openWarranties, 'open date') : 'None open'}
            onPress={() => router.push({ pathname: '/life/money/deadlines', params: { kind: 'warranty' } } as unknown as Href)}
          />
          <Row
            icon="chart"
            title="Monthly budget"
            subtitle={budget ? `${formatMoney(money(budget.limitMinor, budget.currency))} a month` : 'Not set'}
            onPress={() => router.push({ pathname: '/life/money/budget', params: { scope } } as unknown as Href)}
          />
        </ListGroup>
      </View>

      <View style={{ gap: space.s }}>
        <SectionTitle title="Also here" />
        <ListGroup>
          <Row
            icon="clock"
            title="Waiting list"
            subtitle={waiting ? plural(waiting, 'thing', 'things') + ' you’re waiting on' : 'Give a want some time first'}
            onPress={() => router.push('/life/money/waiting' as Href)}
          />
          <Row
            icon="search"
            title="Price notes"
            subtitle="Prices you saw, by shop and date"
            onPress={() => router.push('/life/money/prices' as Href)}
          />
          <Row
            icon="tag"
            title="Gift cards"
            subtitle={giftCards ? plural(giftCards, 'card') + ' with a balance' : 'None yet'}
            onPress={() => router.push('/life/money/giftcards' as Href)}
          />
          <Row
            icon="star"
            title="Loyalty programmes"
            subtitle={programmes ? plural(programmes, 'programme') : 'None yet'}
            onPress={() => router.push('/life/money/loyalty' as Href)}
          />
        </ListGroup>
      </View>

      <Action icon="camera" onPress={() => router.push('/receipt' as Href)}>
        Scan receipt
      </Action>
      <Action icon="plus" secondary onPress={() => router.push({ pathname: '/life/money/purchase', params: { scope } } as unknown as Href)}>
        Add purchase
      </Action>
    </Screen>
  )
}

function budgetLine(state: 'none' | 'under' | 'at' | 'over', remainingMinor: number, limitMinor: number, currency: CurrencyCode) {
  const limit = formatMoney(money(limitMinor, currency))
  if (state === 'over') return `${formatMoney(money(-remainingMinor, currency))} over the ${limit} budget`
  if (state === 'at') return `Budget of ${limit} reached`
  return `${formatMoney(money(remainingMinor, currency))} left of ${limit}`
}

function daysText(days: number) {
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return `${days} days left`
}
