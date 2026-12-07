import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { Icon } from '@/icons'
import { isDateKey, itemsIn, longDate, type Item } from '@/model'
import { errorText, useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, FormError, LoadingState, NotFoundState, ProgressBar, Screen, Small } from '@/ui'
import { doneCount, parseShots, serializeShots, SHOTLIST, type Shot } from '@/features/shots'

// CONTENT-05 Shooting view: tick off her own shots one-handed. Ticks are saved on this phone only; nothing is suggested or sent.
export default function ShotListView() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { items, status, reload } = useStore()
  const item = itemsIn(items, SHOTLIST).find((i) => i.id === id)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Shot list' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Shot list' }} />
        <LoadingState rows={4} />
      </Screen>
    )
  if (!item)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Shot list' }} />
        <NotFoundState what="shot list" onBack={goBack} />
      </Screen>
    )
  return <Shooting item={item} />
}

function Shooting({ item }: { item: Item }) {
  const p = usePalette()
  const { save, notify } = useStore()
  const [shots, setShots] = useState<Shot[]>(() => parseShots(item))
  const [error, setError] = useState('')
  const done = doneCount(shots)
  const left = shots.length - done

  async function persist(next: Shot[], previous: Shot[]) {
    setShots(next)
    setError('')
    try {
      await save('item', { ...stripMeta(item), fields: { ...item.fields, shots: serializeShots(next) } }, item.id)
    } catch (cause) {
      setShots(previous)
      setError(errorText(cause))
    }
  }

  const toggle = (shotId: string) => void persist(shots.map((s) => (s.id === shotId ? { ...s, done: !s.done } : s)), shots)

  function clearTicks() {
    Alert.alert('Clear all ticks?', 'Every shot goes back to not done so you can use the list again. Your shots stay.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear ticks',
        style: 'destructive',
        onPress: () => {
          void persist(shots.map((s) => ({ ...s, done: false })), shots).then(() => notify('Ticks cleared'))
        },
      },
    ])
  }

  const meta = [isDateKey(item.date) ? `Shoot ${longDate(item.date)}` : '', item.fields.place ?? ''].filter(Boolean).join(' · ')
  const summary = shots.length ? `${done} of ${shots.length} shot${shots.length === 1 ? '' : 's'} done` : 'No shots written yet'

  return (
    <Screen>
      <Stack.Screen options={{ title: item.name || 'Shot list' }} />
      <View style={{ gap: space.s }}>
        <Text style={[type.cardTitle, { color: p.ink }]}>{item.name}</Text>
        {meta ? <Small>{meta}</Small> : null}
        <Text style={[type.rowTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>
          {shots.length === 0 ? summary : left === 0 ? 'All shots done' : `${left} left`}
        </Text>
        {shots.length ? <ProgressBar value={done / shots.length} label={summary} /> : null}
        {shots.length ? <Small>{summary}</Small> : null}
      </View>

      <FormError message={error} />

      {shots.length ? (
        <View style={{ gap: space.s }}>
          {shots.map((shot, index) => (
            <Pressable
              key={shot.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: shot.done }}
              accessibilityLabel={`Shot ${index + 1}, ${shot.text}`}
              onPress={() => toggle(shot.id)}
              style={({ pressed }) => ({
                minHeight: 68,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.m,
                paddingHorizontal: space.l,
                paddingVertical: space.m,
                borderRadius: 16,
                backgroundColor: pressed ? p.fill : p.surface,
              })}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  borderWidth: 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderColor: shot.done ? p.accent : p.check,
                  backgroundColor: shot.done ? p.accent : 'transparent',
                }}
              >
                {shot.done ? <Icon name="check" size={18} color={p.onAccent} strokeWidth={2} /> : null}
              </View>
              <Text style={[type.rowTitle, { flex: 1, color: shot.done ? p.muted : p.ink, textDecorationLine: shot.done ? 'line-through' : 'none' }]}>
                {shot.text}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No shots yet</Text>
          <Small>Choose Edit and write the shots you want. Nothing is suggested for you.</Small>
        </View>
      )}

      {item.notes ? <Small>{item.notes}</Small> : null}

      <View style={{ gap: space.s }}>
        {done > 0 ? (
          <Action secondary icon="rotateLeft" onPress={clearTicks}>
            Clear ticks
          </Action>
        ) : null}
        <Action secondary icon="edit" onPress={() => router.push(`/life/content/shots/edit?id=${item.id}` as Href)}>
          Edit
        </Action>
      </View>
    </Screen>
  )
}
