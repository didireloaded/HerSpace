import { router, Stack, type Href } from 'expo-router'
import { View } from 'react-native'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { Action, Empty, ErrorState, ListGroup, LoadingState, Row, Screen, SectionHead, Small } from '@/ui'

// B-12 Personal fragrance wish list. Private notes about scents to try. Not a shop, and no prices or links.
export default function FragranceWishList() {
  const { fragranceWishes, profile, status, reload } = useStore()
  if (!profile.spaces.routines) return <SpaceOff title="Fragrance wish list" space="Beauty" />
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Fragrance wish list' }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Fragrance wish list' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )

  const byName = [...fragranceWishes].sort((a, b) => a.name.localeCompare(b.name))
  const toTry = byName.filter((w) => !w.sampled)
  const sampled = byName.filter((w) => w.sampled)
  const open = (id: string) => router.push({ pathname: '/style/beauty/fragrance-wishlist/edit', params: { id } } as unknown as Href)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Fragrance wish list' }} />
      <Action icon="plus" onPress={() => router.push('/style/beauty/fragrance-wishlist/edit' as Href)}>
        Add a scent
      </Action>
      {toTry.length ? (
        <View>
          <SectionHead title="To try" />
          <ListGroup>
            {toTry.map((w) => (
              <Row key={w.id} icon="droplet" tone="lilac" title={w.name} subtitle={w.house || undefined} onPress={() => open(w.id)} />
            ))}
          </ListGroup>
        </View>
      ) : null}
      {sampled.length ? (
        <View>
          <SectionHead title="Sampled" />
          <ListGroup>
            {sampled.map((w) => (
              <Row key={w.id} icon="droplet" tone="stone" title={w.name} subtitle={w.house || undefined} onPress={() => open(w.id)} />
            ))}
          </ListGroup>
        </View>
      ) : null}
      {!byName.length ? (
        <Empty icon="droplet" title="No scents saved" text="Keep the scents you want to smell again, with a short note about why." />
      ) : null}
      <Small>This list is private. Her Space doesn’t show prices or links for these scents.</Small>
    </Screen>
  )
}
