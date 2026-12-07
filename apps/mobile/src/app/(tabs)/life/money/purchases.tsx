import { formatMoney, money, type CurrencyCode } from '@her-space/domain'
import { spentInMonth } from '@her-space/domain/src/budget.ts'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { purchaseScopeLabels, shortDate, type Purchase, type PurchaseScope } from '@/model'
import { useStore } from '@/store'
import { space, usePalette } from '@/theme'
import { Action, Empty, ErrorState, ListGroup, LoadingState, Row, Screen, Segmented, SectionHead } from '@/ui'

// Purchase history (SHOP-06). Newest first, grouped by month. Each row is one ledger entry.
export default function Purchases() {
  const p = usePalette()
  const { status, reload, purchases } = useStore()
  const [scope, setScope] = useState<PurchaseScope>('personal')

  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Purchases' }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Purchases' }} />
        <ErrorState message="Your purchases couldn’t be loaded." onRetry={reload} />
      </Screen>
    )

  const list = purchases
    .filter((x) => x.scope === scope)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const groups = groupByMonth(list)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Purchases' }} />
      <Segmented
        label="Scope"
        options={[
          { value: 'personal', label: purchaseScopeLabels.personal },
          { value: 'business', label: purchaseScopeLabels.business },
        ]}
        value={scope}
        onChange={setScope}
      />

      {groups.length ? (
        groups.map((group) => {
          const total = spentInMonth(list, group.month, scope)
          return (
            <View key={group.month} style={{ gap: space.s }}>
              <SectionHead title={monthTitle(group.month)}>
                {total.ok && total.currency ? (
                  <Text style={{ color: p.muted, fontSize: 14, fontVariant: ['tabular-nums'] }}>
                    {formatMoney(money(total.totalMinor, total.currency as CurrencyCode))}
                  </Text>
                ) : null}
              </SectionHead>
              <ListGroup>
                {group.items.map((x) => (
                  <Row
                    key={x.id}
                    icon="bag"
                    title={x.item}
                    subtitle={[x.merchant, shortDate(x.date)].filter(Boolean).join(' · ')}
                    onPress={() => router.push({ pathname: '/life/money/purchase', params: { id: x.id } } as unknown as Href)}
                    right={
                      <Text style={{ color: p.ink, fontSize: 15, fontWeight: '500', fontVariant: ['tabular-nums'], marginRight: space.s }}>
                        {formatMoney(money(x.amountMinor, x.currency))}
                      </Text>
                    }
                  />
                ))}
              </ListGroup>
            </View>
          )
        })
      ) : (
        <Empty
          icon="bag"
          title={`No ${purchaseScopeLabels[scope].toLowerCase()} purchases yet`}
          text="Log a purchase by hand to see where your money goes. Nothing is pulled from your bank or card."
        >
          <Action onPress={() => router.push({ pathname: '/life/money/purchase', params: { scope } } as unknown as Href)} icon="plus">
            Add purchase
          </Action>
        </Empty>
      )}

      {groups.length ? (
        <Action icon="plus" onPress={() => router.push({ pathname: '/life/money/purchase', params: { scope } } as unknown as Href)}>
          Add purchase
        </Action>
      ) : null}
    </Screen>
  )
}

function groupByMonth(list: Purchase[]) {
  const groups: { month: string; items: Purchase[] }[] = []
  for (const item of list) {
    const month = item.date.slice(0, 7)
    const last = groups[groups.length - 1]
    if (last && last.month === month) last.items.push(item)
    else groups.push({ month, items: [item] })
  }
  return groups
}

function monthTitle(month: string) {
  const [year = 1970, monthNumber = 1] = month.split('-').map(Number)
  return new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}
