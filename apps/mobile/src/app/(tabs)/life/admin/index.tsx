import { addMoney, formatMoney, type CurrencyCode } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { Card, SectionTitle } from '@/kit'
import { daysBetween, isDateKey, longDate, plural, relativeDay, shortDate, todayKey, yearlyAmount } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// Renewals inside this many days appear under Due soon.
const soonDays = 60

// LIFE-02, LIFE-03, LIFE-10, LIFE-11 overview. Each row opens one list. Goals (LIFE-04) reuse the existing goals screen.
export default function LifeAdmin() {
  const p = usePalette()
  const { status, reload, licences, subscriptions, lifeWishes, assets, projects, profile, docs, items } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Life admin' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Life admin' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const bucketLeft = items.filter((x) => x.collection === 'bucket' && !x.done).length
  const vaultCount = docs.filter((d) => d.area === 'personal').length
  const licence = licences[0]
  const activeSubs = subscriptions.filter((s) => s.status === 'active')
  const wanted = lifeWishes.filter((w) => !w.got)
  const goals = projects.filter((g) => g.kind === 'goal' && !g.archived)

  const dueSoon: { key: string; title: string; day: string; icon: 'calendar' | 'repeat'; href: string }[] = [
    ...(licence && isDateKey(licence.renewOn) && daysBetween(today, licence.renewOn) <= soonDays
      ? [{ key: licence.id, title: 'Driver’s licence', day: licence.renewOn, icon: 'calendar' as const, href: '/life/admin/licence' }]
      : []),
    ...activeSubs
      .filter((s) => isDateKey(s.nextRenewal) && daysBetween(today, s.nextRenewal) <= soonDays)
      .map((s) => ({
        key: s.id,
        title: s.name || 'Untitled subscription',
        day: s.nextRenewal,
        icon: 'repeat' as const,
        href: `/life/admin/subscription?id=${s.id}`,
      })),
  ].sort((a, b) => a.day.localeCompare(b.day))

  const yearly = totalText(
    activeSubs.flatMap((s) => (s.amount === null ? [] : [{ amountMinor: yearlyAmount(s.amount, s.cycle), currency: s.currency }])),
  )
  const belongingsValue = totalText(
    assets.flatMap((a) => (a.value === null ? [] : [{ amountMinor: a.value, currency: a.currency }])),
  )

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Life admin' }} />
      <Small>Records you type in. Nothing is read from banks or documents.</Small>

      <View>
        <SectionTitle title="Due soon" />
        {dueSoon.length ? (
          <ListGroup>
            {dueSoon.map((item) => {
              const passed = daysBetween(today, item.day) < 0
              return (
                <Row
                  key={item.key}
                  icon={item.icon}
                  title={item.title}
                  subtitle={passed ? `Renewal date passed on ${shortDate(item.day)}. Update it.` : `Renewal ${relativeDay(item.day, today)}`}
                  onPress={() => router.push(item.href as Href)}
                />
              )
            })}
          </ListGroup>
        ) : (
          <Card style={{ paddingVertical: space.m }}>
            <Text style={[type.body, { color: p.muted }]}>{`Nothing due in the next ${soonDays} days`}</Text>
          </Card>
        )}
      </View>

      <View>
        <SectionTitle title="Records" />
        <ListGroup>
          <Row
            icon="calendar"
            title="Driver’s licence"
            subtitle={licence && isDateKey(licence.renewOn) ? `Renews ${longDate(licence.renewOn)}` : 'Add the renewal date'}
            onPress={() => router.push('/life/admin/licence' as Href)}
          />
          <Row
            icon="lock"
            title="Document vault"
            subtitle={vaultCount ? plural(vaultCount, 'document') : 'Keep photos of papers on this phone'}
            onPress={() => router.push('/life/admin/vault' as Href)}
          />
          <Row
            icon="repeat"
            title="Subscriptions"
            subtitle={
              activeSubs.length
                ? [plural(activeSubs.length, 'active'), yearly ? `${yearly} a year` : ''].filter(Boolean).join(' · ')
                : 'Add subscriptions you pay for'
            }
            onPress={() => router.push('/life/admin/subscriptions' as Href)}
          />
          <Row
            icon="star"
            title="Wish lists"
            subtitle={wanted.length ? `${plural(wanted.length, 'wanted item', 'wanted items')}` : 'Start a list of things you want'}
            onPress={() => router.push('/life/admin/wishes' as Href)}
          />
          <Row
            icon="package"
            title="Valuable belongings"
            subtitle={
              assets.length
                ? [plural(assets.length, 'item'), belongingsValue ? `${belongingsValue} entered` : ''].filter(Boolean).join(' · ')
                : 'Record things worth keeping track of'
            }
            onPress={() => router.push('/life/admin/inventory' as Href)}
          />
          <Row
            icon="flag"
            title="Bucket list"
            subtitle={bucketLeft ? plural(bucketLeft, 'dream') + ' still to do' : 'Things you want to do one day'}
            onPress={() => router.push('/life/admin/bucket' as Href)}
          />
          {profile.spaces.goals ? (
            <Row
              icon="target"
              title="Goals and milestones"
              subtitle={goals.length ? plural(goals.length, 'active goal') : 'Set a goal and its steps'}
              onPress={() => router.push('/life/goals')}
            />
          ) : null}
        </ListGroup>
      </View>
    </Screen>
  )
}

// One line per currency, exact integer totals in that currency's minor units.
function totalText(items: { amountMinor: number; currency: CurrencyCode }[]) {
  const totals = new Map<CurrencyCode, number>()
  for (const item of items) {
    const sum = addMoney({ amountMinor: totals.get(item.currency) ?? 0, currency: item.currency }, item)
    totals.set(item.currency, sum.amountMinor)
  }
  return [...totals].map(([currency, amountMinor]) => formatMoney({ amountMinor, currency })).join(' and ')
}
