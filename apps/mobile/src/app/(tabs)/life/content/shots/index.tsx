import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Card, StatusChip } from '@/kit'
import { isDateKey, itemsIn, longDate, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, LoadingState, ProgressBar, Screen, Small } from '@/ui'
import { doneCount, isFinished, parseShots, progressText, SHOTLIST } from '@/features/shots'

// CONTENT-05 Personal shot lists. Shows lists she wrote herself: no shots are suggested and nothing uses the camera.
export default function ShotLists() {
  const p = usePalette()
  const { items, status, reload } = useStore()
  const [finished, setFinished] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Shot lists' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Shot lists' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const lists = itemsIn(items, SHOTLIST).map((item) => ({ item, shots: parseShots(item) }))
  const finishedLists = lists.filter((l) => isFinished(l.shots))
  const openLists = lists.filter((l) => !isFinished(l.shots))
  const shown = (finished ? finishedLists : openLists).slice().sort(byDate)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Shot lists' }} />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Open" count={openLists.length} selected={!finished} onPress={() => setFinished(false)} />
        <StatusChip label="Finished" count={finishedLists.length} selected={finished} onPress={() => setFinished(true)} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/content/shots/edit' as Href)}>
        New shot list
      </Action>

      {shown.length ? (
        <View style={{ gap: space.m }}>
          {shown.map(({ item, shots }) => (
            <ListCard key={item.id} item={item} total={shots.length} done={doneCount(shots)} text={progressText(shots)} />
          ))}
        </View>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{finished ? 'Nothing finished yet' : 'No shot lists yet'}</Text>
          <Small>
            {finished
              ? 'A list moves here once every shot on it is ticked.'
              : 'Add a list and write each shot yourself. Nothing is suggested or filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

function ListCard({ item, total, done, text }: { item: Item; total: number; done: number; text: string }) {
  const p = usePalette()
  const meta = [isDateKey(item.date) ? `Shoot ${longDate(item.date)}` : '', item.fields.place ?? ''].filter(Boolean).join(' · ')
  const name = item.name || 'Untitled shot list'
  return (
    <Card label={`${name}, ${text}`} onPress={() => router.push(`/life/content/shots/${item.id}` as Href)} style={{ gap: space.s }}>
      <Text style={[type.rowTitle, { color: p.ink }]}>{name}</Text>
      {meta ? <Small>{meta}</Small> : null}
      <Small>{text}</Small>
      {total ? <ProgressBar value={done / total} label={text} /> : null}
    </Card>
  )
}

function byDate(a: { item: Item }, b: { item: Item }) {
  const da = isDateKey(a.item.date) ? a.item.date : '9999-12-31'
  const db = isDateKey(b.item.date) ? b.item.date : '9999-12-31'
  return da.localeCompare(db) || a.item.name.localeCompare(b.item.name)
}
