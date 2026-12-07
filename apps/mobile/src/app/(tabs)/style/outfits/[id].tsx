import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta, useLogWear } from '@/hooks'
import { availabilityLabels, isWearable, relativeDay, sinceText, todayKey } from '@/model'
import { outfitItems } from '@/outfits'
import { OutfitPreview } from '@/parts'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, FormError, ListGroup, Notice, NotFoundState, Row, Screen, SectionHead, Small } from '@/ui'

// W09 Outfit detail
export default function OutfitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { outfits, garments, outfitPlans, wears, save } = useStore()
  const logWear = useLogWear()
  const [error, setError] = useState('')
  const [pending, setPending] = useState('')
  const outfit = outfits.find((o) => o.id === id)
  if (!outfit)
    return (
      <Screen>
        <NotFoundState what="outfit" onBack={goBack} />
      </Screen>
    )
  const items = outfitItems(outfit, garments)
  const away = items.filter((g) => !isWearable(g.status))
  const plans = outfitPlans.filter((p) => p.outfitId === outfit.id && p.date >= todayKey()).sort((a, b) => a.date.localeCompare(b.date))
  const worn = wears.filter((w) => w.outfitId === outfit.id).sort((a, b) => b.date.localeCompare(a.date))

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
      <Stack.Screen options={{ title: outfit.name }} />
      <OutfitPreview outfit={outfit} garments={garments} />
      <Small>
        {[
          [...outfit.occasions, ...outfit.seasons].join(', '),
          worn.length ? `Worn ${worn.length} ${worn.length === 1 ? 'time' : 'times'}, last ${sinceText(worn[0]!.date)}` : 'Not worn yet',
        ]
          .filter(Boolean)
          .join(' · ')}
      </Small>
      {away.length > 0 && (
        <Notice title="Not everything is available">{away.map((g) => `${g.name}: ${availabilityLabels[g.status].toLowerCase()}`).join('. ')}</Notice>
      )}
      <FormError message={error} />
      <View style={{ gap: space.s }}>
        <Action icon="calendar" onPress={() => router.push({ pathname: '/outfit-plan', params: { outfitId: outfit.id } })}>
          Plan this look
        </Action>
        <Action secondary icon="check" pending={pending === 'wear'} disabled={away.length > 0} onPress={() => void run('wear', () => logWear(items, outfit))}>
          Log worn today
        </Action>
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <Action secondary icon="edit" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/outfit', params: { id: outfit.id } })}>
            Edit
          </Action>
          <Action
            secondary
            icon="archive"
            style={{ flex: 1 }}
            pending={pending === 'archive'}
            onPress={() => void run('archive', () => save('outfit', { ...stripMeta(outfit), archived: !outfit.archived }, outfit.id))}
          >
            {outfit.archived ? 'Restore' : 'Archive'}
          </Action>
        </View>
      </View>
      <View>
        <SectionHead title="Pieces" />
        <ListGroup>
          {items.map((g) => (
            <Row
              key={g.id}
              icon="shirt"
              title={g.name}
              subtitle={`${g.category} · ${availabilityLabels[g.status]}`}
              onPress={() => router.push({ pathname: '/style/wardrobe/[id]', params: { id: g.id } })}
            />
          ))}
        </ListGroup>
      </View>
      {plans.length > 0 && (
        <View>
          <SectionHead title="Planned" />
          <ListGroup>
            {plans.map((p) => (
              <Row key={p.id} icon="calendar" title={relativeDay(p.date)} subtitle={p.note || undefined} onPress={() => router.push({ pathname: '/outfit-plan', params: { id: p.id } })} />
            ))}
          </ListGroup>
        </View>
      )}
      <Small>Sharing a look isn’t available yet. Outfits stay on this phone.</Small>
    </Screen>
  )
}
