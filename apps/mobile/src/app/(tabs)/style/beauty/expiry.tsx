import { router, Stack } from 'expo-router'
import { View } from 'react-native'
import { daysBetween, expiryText, isDateKey, plural, todayKey, type Product } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space } from '@/theme'
import { type Tone } from '@/theme'
import { Action, Empty, ErrorState, ListGroup, LoadingState, Notice, Row, Screen, SectionHead, Small } from '@/ui'

// B-07 Cosmetic expiration. Only the dates you entered for products in use. Nothing is calculated or invented.
export default function ExpiryDates() {
  const { products, profile, status, reload } = useStore()
  if (!profile.spaces.routines) return <SpaceOff title="Product dates" space="Beauty" />
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Product dates' }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Product dates' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )

  const today = todayKey()
  const inUse = products.filter((p) => p.status === 'active')
  const dated = inUse.filter((p) => isDateKey(p.expires)).sort((a, b) => a.expires.localeCompare(b.expires))
  const days = (p: Product) => daysBetween(today, p.expires)
  const groups: { title: string; tone: Tone; items: Product[] }[] = [
    { title: 'Past the date you entered', tone: 'stone', items: dated.filter((p) => days(p) < 0) },
    { title: 'Next 30 days', tone: 'lilac', items: dated.filter((p) => days(p) >= 0 && days(p) <= 30) },
    { title: 'Later', tone: 'sage', items: dated.filter((p) => days(p) > 30) },
  ]
  const undated = inUse.length - dated.length

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Product dates' }} />
      <Notice icon="clock" title="Dates you entered">
        {'Her Space can’t check these dates. Phone reminders for product dates aren’t set up yet.'}
      </Notice>
      {dated.length ? (
        groups
          .filter((g) => g.items.length)
          .map((g) => (
            <View key={g.title}>
              <SectionHead title={g.title} />
              <ListGroup>
                {g.items.map((p) => (
                  <Row
                    key={p.id}
                    icon="clock"
                    tone={g.tone}
                    title={p.name}
                    subtitle={[p.brand, expiryText(p, today)].filter(Boolean).join(' · ')}
                    onPress={() => router.push({ pathname: '/style/beauty/products/[id]', params: { id: p.id } })}
                  />
                ))}
              </ListGroup>
            </View>
          ))
      ) : (
        <Empty
          icon="clock"
          title="No dates to watch"
          text="Add the use-by date from a product’s label, and it will show here in date order."
        >
          <Action secondary icon="package" onPress={() => router.push('/style/beauty/products')}>
            Product shelf
          </Action>
        </Empty>
      )}
      {undated > 0 ? (
        <Small>{`${plural(undated, 'product')} in use with no date entered. ${undated === 1 ? 'It stays' : 'They stay'} on your shelf.`}</Small>
      ) : null}
    </Screen>
  )
}
