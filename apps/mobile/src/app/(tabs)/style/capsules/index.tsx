import { router, Stack, type Href } from 'expo-router'
import { View } from 'react-native'
import { type Garment, type Item, itemsIn } from '@/model'
import { GarmentArt } from '@/parts'
import { useStore } from '@/store'
import { radius, space } from '@/theme'
import { Action, Empty, ErrorState, ListGroup, LoadingState, Row, Screen } from '@/ui'

export const CAPSULE = 'capsule'

// Ids stored in fields.garments as JSON text. Anything unreadable counts as empty.
export function capsuleIds(capsule: Item): string[] {
  try {
    const raw: unknown = JSON.parse(capsule.fields.garments ?? '[]')
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

// Pieces still in the wardrobe, in the order she picked them. Deleted garments are dropped quietly.
export function capsuleGarments(capsule: Item, garments: Garment[]): Garment[] {
  const byId = new Map(garments.map((g) => [g.id, g]))
  return capsuleIds(capsule).flatMap((id) => byId.get(id) ?? [])
}

export const pieces = (n: number) => `${n} ${n === 1 ? 'piece' : 'pieces'}`

// STYLE-02 Capsule wardrobe builder. Lists capsules she made from her own garments. It never suggests pieces or scores a capsule.
export default function Capsules() {
  const { status, reload, items, garments } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Capsules' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Capsules' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const list = itemsIn(items, CAPSULE)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Capsules' }} />
      <Action icon="plus" onPress={() => router.push('/style/capsules/edit' as Href)}>
        New capsule
      </Action>
      {list.length ? (
        <ListGroup>
          {list.map((c, i) => {
            const own = capsuleGarments(c, garments)
            return (
              <Row
                key={c.id}
                first={i === 0}
                title={c.name || 'Untitled capsule'}
                subtitle={[pieces(own.length), c.notes.trim()].filter(Boolean).join(' · ')}
                onPress={() => router.push(`/style/capsules/${c.id}` as Href)}
                right={
                  own.length ? (
                    <View style={{ flexDirection: 'row', gap: space.xs }}>
                      {own.slice(0, 3).map((g) => (
                        <View
                          key={g.id}
                          style={{ width: 32, height: 32, borderRadius: radius.compact, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <GarmentArt item={g} size={18} />
                        </View>
                      ))}
                    </View>
                  ) : undefined
                }
              />
            )
          })}
        </ListGroup>
      ) : (
        <Empty
          icon="layers"
          title="No capsules yet"
          text="A capsule is a small set of pieces from your wardrobe that you choose. You pick every piece. Nothing is filled in for you."
        />
      )}
    </Screen>
  )
}
