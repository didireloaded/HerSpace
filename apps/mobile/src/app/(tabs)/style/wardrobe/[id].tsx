import { formatMoney } from '@her-space/domain'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta, useLogWear } from '@/hooks'
import { availabilityLabels, categoryTones, isWearable, relativeDay, sinceText } from '@/model'
import { GarmentArt } from '@/parts'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Body, FormError, ListGroup, MediaBox, NotFoundState, Row, Screen, Small } from '@/ui'
import { wearStats } from '@/wardrobe'

// W05 Clothing item
export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { garments, outfits, wears, save } = useStore()
  const logWear = useLogWear()
  const [error, setError] = useState('')
  const [pending, setPending] = useState('')
  const item = garments.find((g) => g.id === id)
  if (!item)
    return (
      <Screen>
        <NotFoundState what="item" onBack={goBack} />
      </Screen>
    )
  const stats = wearStats(item, wears)
  const usedIn = outfits.filter((o) => o.items.includes(item.id))
  const perWear = item.price != null && stats.count ? formatMoney({ amountMinor: Math.round(item.price / stats.count), currency: item.currency }) : ''

  async function run(key: string, action: () => Promise<unknown>) {
    setPending(key)
    setError('')
    try {
      await action()
    } catch (cause) {
      setError(errorText(cause))
    } finally {
      setPending('')
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: item.name }} />
      <MediaBox tone={categoryTones[item.category]}>
        <GarmentArt item={item} size={64} />
      </MediaBox>
      <View style={{ gap: space.xs }}>
        <Body>{[item.category, item.color, item.condition].filter(Boolean).join(' · ')}</Body>
        <Small>
          {[
            availabilityLabels[item.status] + (item.status === 'lent' && item.lentTo ? ` to ${item.lentTo}` : '') + (item.returnBy ? `, due back ${relativeDay(item.returnBy)}` : ''),
            [...item.seasons, ...item.occasions].join(', '),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Small>
        <Small>
          {stats.count
            ? `Worn ${stats.count} ${stats.count === 1 ? 'time' : 'times'}, last ${sinceText(stats.last)}${perWear ? ` · ${perWear} per wear` : ''}`
            : 'No wears logged yet'}
        </Small>
        {item.care ? <Small>{`Care: ${item.care}`}</Small> : null}
        {item.notes ? <Body muted>{item.notes}</Body> : null}
      </View>
      <FormError message={error} />
      <View style={{ gap: space.s }}>
        <Action icon="check" pending={pending === 'wear'} disabled={!isWearable(item.status)} onPress={() => void run('wear', () => logWear([item]))}>
          {isWearable(item.status) ? 'Log worn today' : `Can’t log: ${availabilityLabels[item.status].toLowerCase()}`}
        </Action>
        <Action secondary icon="layers" onPress={() => router.push({ pathname: '/outfit', params: { with: item.id } })}>
          Build outfit
        </Action>
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <Action secondary icon="heart" style={{ flex: 1 }} pending={pending === 'fav'} onPress={() => void run('fav', () => save('garment', { ...stripMeta(item), favorite: !item.favorite }, item.id))}>
            {item.favorite ? 'Unfavourite' : 'Favourite'}
          </Action>
          <Action secondary icon="laundry" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/availability', params: { id: item.id } })}>
            Availability
          </Action>
        </View>
        <Action secondary icon="edit" onPress={() => router.push({ pathname: '/garment', params: { id: item.id } })}>
          Edit or delete
        </Action>
      </View>
      {usedIn.length > 0 && (
        <ListGroup>
          {usedIn.map((o) => (
            <Row key={o.id} icon="layers" title={o.name} subtitle="Outfit" onPress={() => router.push({ pathname: '/style/outfits/[id]', params: { id: o.id } })} />
          ))}
        </ListGroup>
      )}
    </Screen>
  )
}
