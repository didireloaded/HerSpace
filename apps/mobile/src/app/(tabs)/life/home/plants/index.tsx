import { router, Stack, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { stripMeta } from '@/hooks'
import { addDays, daysBetween, isDateKey, itemsIn, todayKey, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'
import { scheduleWatering } from './edit'

// HOME-13 Plant watering reminders. Lists the plants she added by next watering day. It does not suggest intervals or identify plants.
export default function Plants() {
  const p = usePalette()
  const { status, reload, items, save, notify, profile } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Plants' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Plants' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const plants = itemsIn(items, 'plant').slice().sort(byNext)

  async function watered(plant: Item) {
    const days = plant.quantity ?? 0
    const until = days >= 1 ? addDays(today, days) : ''
    try {
      await save('item', { ...stripMeta(plant), date: today, until }, plant.id)
      const scheduled = await scheduleWatering(plant.id, plant.name, plant.done ? until : '', profile.alerts)
      notify(plant.done && !scheduled ? 'Watered, no reminder set' : 'Marked as watered')
    } catch {
      notify('Couldn’t save that. Try again.', true)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Plants' }} />
      <Action icon="plus" onPress={() => router.push('/life/home/plants/edit' as Href)}>
        Add plant
      </Action>

      {plants.length ? (
        <ListGroup>
          {plants.map((plant, i) => (
            <Row
              key={plant.id}
              first={i === 0}
              icon="droplet"
              title={plant.name || 'Untitled plant'}
              subtitle={subtitle(plant, today)}
              onPress={() => router.push(`/life/home/plants/edit?id=${plant.id}` as Href)}
              right={
                <Action secondary onPress={() => void watered(plant)}>
                  Watered
                </Action>
              }
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No plants yet</Text>
          <Small>Add a plant, choose how many days between waterings and when you last watered it. Nothing is filled in for you.</Small>
        </View>
      )}
    </Screen>
  )
}

function byNext(a: Item, b: Item) {
  const da = isDateKey(a.until) ? a.until : '9999-12-31'
  const db = isDateKey(b.until) ? b.until : '9999-12-31'
  return da.localeCompare(db) || a.name.localeCompare(b.name)
}

function dueText(until: string, today: string) {
  const diff = daysBetween(today, until)
  if (diff === 0) return 'Water today'
  if (diff < 0) return `Due ${-diff} ${diff === -1 ? 'day' : 'days'} ago`
  return `In ${diff} ${diff === 1 ? 'day' : 'days'}`
}

function subtitle(plant: Item, today: string) {
  const due = isDateKey(plant.until) ? dueText(plant.until, today) : 'No watering date'
  return [plant.fields.place, due].filter(Boolean).join(' · ')
}
