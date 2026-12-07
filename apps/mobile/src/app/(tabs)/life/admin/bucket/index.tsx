import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { sameTheme, themeOf, usedThemes } from '@/features/bucket'
import { Card, ChoiceChip, StatusChip } from '@/kit'
import { isDateKey, itemsIn, longDate, todayKey, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, DateField, ErrorState, ListGroup, LoadingState, Row, Screen, Small, TextAction } from '@/ui'

// LIFE-08 Personal bucket list. Only dreams she types in. Nothing is suggested, scheduled or scored.
export default function BucketList() {
  const p = usePalette()
  const { status, reload, items, save, notify } = useStore()
  const [showDone, setShowDone] = useState(false)
  const [theme, setTheme] = useState('')
  const [doingId, setDoingId] = useState('')
  const [when, setWhen] = useState(todayKey())
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Bucket list' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Bucket list' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, 'bucket')
  const todo = all.filter((i) => !i.done)
  const done = all.filter((i) => i.done)
  const themes = usedThemes(all)
  const activeTheme = themes.find((t) => sameTheme(t, theme)) ?? ''
  const pool = showDone ? done : todo
  const list = pool
    .filter((i) => !activeTheme || sameTheme(themeOf(i), activeTheme))
    .slice()
    .sort((a, b) => (showDone ? (b.date || '').localeCompare(a.date || '') : a.createdAt.localeCompare(b.createdAt)))
  const doing = all.find((i) => i.id === doingId && !i.done)

  function startDid(item: Item) {
    setDoingId(item.id)
    setWhen(todayKey())
    setError('')
  }

  async function confirmDid(item: Item) {
    if (!isDateKey(when)) {
      setError('Pick a valid date.')
      return
    }
    setPending(true)
    setError('')
    try {
      const { id: _i, revision: _r, createdAt: _c, updatedAt: _u, ...data } = item
      await save('item', { ...data, done: true, date: when }, item.id)
      setDoingId('')
      notify('Marked as done')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Couldn’t save. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Bucket list' }} />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Still to do" count={todo.length} selected={!showDone} onPress={() => setShowDone(false)} />
        <StatusChip label="Done" count={done.length} selected={showDone} onPress={() => setShowDone(true)} />
      </View>

      {themes.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          <ChoiceChip label="All themes" selected={!activeTheme} onPress={() => setTheme('')} />
          {themes.map((t) => (
            <ChoiceChip key={t} label={t} selected={sameTheme(t, activeTheme)} onPress={() => setTheme(sameTheme(t, activeTheme) ? '' : t)} />
          ))}
        </View>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/admin/bucket/edit' as Href)}>
        Add a dream
      </Action>

      {doing ? (
        <Card>
          <View style={{ gap: space.m }}>
            <Text style={[type.rowTitle, { color: p.ink }]}>{doing.name}</Text>
            <DateField label="Date you did it" value={when} onChange={setWhen} />
            {error ? <Text style={[type.small, { color: p.danger }]}>{error}</Text> : null}
            <View style={{ flexDirection: 'row', gap: space.s }}>
              <Action pending={pending} style={{ flex: 1 }} onPress={() => void confirmDid(doing)}>
                Save
              </Action>
              <Action secondary style={{ flex: 1 }} onPress={() => setDoingId('')}>
                Cancel
              </Action>
            </View>
          </View>
        </Card>
      ) : null}

      {list.length ? (
        <ListGroup>
          {list.map((item, index) => {
            const t = themeOf(item)
            const parts = [t, item.done && isDateKey(item.date) ? `Done ${longDate(item.date)}` : ''].filter(Boolean)
            return (
              <Row
                key={item.id}
                first={index === 0}
                icon={item.done ? 'check' : 'star'}
                title={item.name || 'Untitled dream'}
                subtitle={parts.join(' · ') || undefined}
                onPress={() => router.push(`/life/admin/bucket/edit?id=${item.id}` as Href)}
                right={item.done ? undefined : <TextAction icon="check" onPress={() => startDid(item)}>Did it</TextAction>}
              />
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>
            {all.length === 0 ? 'No dreams yet' : showDone ? 'Nothing done here yet' : 'Nothing left to do here'}
          </Text>
          <Small>
            {all.length === 0
              ? 'Add things you want to do in your life. Nothing is filled in for you, and there are no dates or targets unless you add them.'
              : showDone
                ? 'When you finish something, tap Did it on the dream and it moves here.'
                : 'Add another dream, or clear the theme filter.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}
