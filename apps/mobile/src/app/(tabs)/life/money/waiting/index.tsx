import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { stripMeta } from '@/hooks'
import { isDateKey, itemsIn, relativeDay, todayKey, type Item } from '@/model'
import { cancelReminder } from '@/reminders'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, SectionHead, Small } from '@/ui'

// SHOP-12 Impulse purchase waiting list. Items and wait dates are typed in by her. It does not look up prices, score choices or judge them.
export default function WaitingList() {
  const p = usePalette()
  const { status, reload, items, save, notify } = useStore()
  const [decided, setDecided] = useState(false)
  const [busy, setBusy] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Waiting list' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Waiting list' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const all = itemsIn(items, 'waiting')
  const open = all.filter((i) => i.status === '')
  const closed = all.filter((i) => i.status !== '').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const waiting = open.filter((i) => !isOver(i, today)).sort(byEnd)
  const over = open.filter((i) => isOver(i, today)).sort(byEnd)

  async function decide(item: Item, decision: 'bought' | 'let-go') {
    setBusy(item.id)
    try {
      await save('item', { ...stripMeta(item), status: decision }, item.id)
      await cancelReminder(item.id).catch(() => undefined)
      notify(decision === 'bought' ? 'Marked as bought' : 'Marked as let go')
    } catch {
      notify('Couldn’t save that. Try again.')
    } finally {
      setBusy('')
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Waiting list' }} />
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Open" count={open.length} selected={!decided} onPress={() => setDecided(false)} />
        <StatusChip label="Decided" count={closed.length} selected={decided} onPress={() => setDecided(true)} />
      </View>

      <Action icon="plus" onPress={() => router.push('/life/money/waiting/edit' as Href)}>
        Add something to wait on
      </Action>

      {decided ? (
        closed.length ? (
          <ListGroup>
            {closed.map((i, n) => (
              <Row
                key={i.id}
                first={n === 0}
                icon={i.status === 'bought' ? 'bag' : 'archive'}
                title={i.name || 'Untitled item'}
                subtitle={[i.status === 'bought' ? 'Bought' : 'Let go', priceText(i)].filter(Boolean).join(' · ')}
                onPress={() => router.push(`/life/money/waiting/edit?id=${i.id}` as Href)}
              />
            ))}
          </ListGroup>
        ) : (
          <Blank title="Nothing decided yet" text="Items you mark as bought or let go are kept here for reference." />
        )
      ) : open.length ? (
        <>
          <View style={{ gap: space.s }}>
            <SectionHead title="Wait is over" />
            {over.length ? (
              over.map((i) => (
                <View key={i.id} style={{ gap: space.s }}>
                  <ListGroup>
                    <Row
                      first
                      icon="clock"
                      title={i.name || 'Untitled item'}
                      subtitle={[`Wait ended ${relativeDay(i.until, today).toLowerCase()}`, priceText(i)].filter(Boolean).join(' · ')}
                      onPress={() => router.push(`/life/money/waiting/edit?id=${i.id}` as Href)}
                    />
                  </ListGroup>
                  <View style={{ flexDirection: 'row', gap: space.s }}>
                    <Action style={{ flex: 1 }} secondary disabled={busy === i.id} onPress={() => void decide(i, 'bought')}>
                      Bought
                    </Action>
                    <Action style={{ flex: 1 }} secondary disabled={busy === i.id} onPress={() => void decide(i, 'let-go')}>
                      Let go
                    </Action>
                  </View>
                </View>
              ))
            ) : (
              <Small>Nothing has finished waiting.</Small>
            )}
          </View>

          <View style={{ gap: space.s }}>
            <SectionHead title="Still waiting" />
            {waiting.length ? (
              <ListGroup>
                {waiting.map((i, n) => (
                  <Row
                    key={i.id}
                    first={n === 0}
                    icon="clock"
                    title={i.name || 'Untitled item'}
                    subtitle={[`Wait ends ${relativeDay(i.until, today).toLowerCase()}`, priceText(i)].filter(Boolean).join(' · ')}
                    onPress={() => router.push(`/life/money/waiting/edit?id=${i.id}` as Href)}
                  />
                ))}
              </ListGroup>
            ) : (
              <Small>Nothing is waiting right now.</Small>
            )}
          </View>
        </>
      ) : (
        <Blank
          title="Nothing on the list"
          text="Add something you are thinking of buying and pick how long to wait. Nothing is filled in for you."
        />
      )}
    </Screen>
  )

  function Blank({ title, text }: { title: string; text: string }) {
    return (
      <View style={{ gap: space.s, paddingVertical: space.m }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>{title}</Text>
        <Small>{text}</Small>
      </View>
    )
  }
}

function isOver(i: Item, today: string) {
  return !isDateKey(i.until) || i.until <= today
}

function byEnd(a: Item, b: Item) {
  return (isDateKey(a.until) ? a.until : '0000-00-00').localeCompare(isDateKey(b.until) ? b.until : '0000-00-00') || a.name.localeCompare(b.name)
}

function priceText(i: Item) {
  return i.amountMinor === null ? '' : formatMoney({ amountMinor: i.amountMinor, currency: i.currency })
}
