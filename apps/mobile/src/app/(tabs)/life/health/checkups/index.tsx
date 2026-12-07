import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { addMonths, CHECKUP, everyLabel, kindOf, scheduleCheckup } from '@/features/checkups'
import { stripMeta } from '@/hooks'
import { daysBetween, isDateKey, itemsIn, longDate, relativeDay, todayKey, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, DateField, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// HEALTH-07 and HEALTH-08 Dental and eye check-up reminders. Dates and intervals are typed by her. It does not suggest how often to go and keeps no notes or results.
export default function Checkups() {
  const p = usePalette()
  const { status, reload, items, save, notify, profile } = useStore()
  const [wentId, setWentId] = useState('')
  const [wentOn, setWentOn] = useState(todayKey())
  const [pending, setPending] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Check-ups' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Check-ups' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const list = itemsIn(items, CHECKUP).slice().sort(byNext)

  async function markWent(c: Item) {
    if (!isDateKey(wentOn) || pending) return
    setPending(true)
    try {
      const months = c.quantity ?? 0
      const until = months > 0 ? addMonths(wentOn, months) : c.until
      const saved = await save('item', { ...stripMeta(c), date: wentOn, until }, c.id)
      const scheduled = await scheduleCheckup(saved.id, c.fields.remind === 'yes', until, profile.alerts)
      setWentId('')
      notify(c.fields.remind === 'yes' && !scheduled ? 'Visit saved, next date updated without a reminder' : 'Visit saved, next date updated')
    } catch {
      notify('Couldn’t save. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Check-ups' }} />
      <Small>Add a dental or eye check-up, how often you go, and when you last went. You choose the interval. Do not add notes or results here.</Small>
      <Action icon="plus" onPress={() => router.push('/life/health/checkups/edit' as Href)}>
        Add check-up
      </Action>

      {list.length ? (
        <View style={{ gap: space.l }}>
          {list.map((c) => (
            <View key={c.id} style={{ gap: space.s }}>
              <ListGroup>
                <Row
                  first
                  icon={kindOf(c) === 'Eye' ? 'eye' : 'calendar'}
                  title={c.name || kindOf(c)}
                  subtitle={subtitle(c, today)}
                  onPress={() => router.push(`/life/health/checkups/edit?id=${c.id}` as Href)}
                />
              </ListGroup>
              {wentId === c.id ? (
                <View style={{ gap: space.s }}>
                  <DateField label="Date you went" value={wentOn} onChange={setWentOn} />
                  <Action pending={pending} disabled={!isDateKey(wentOn)} onPress={() => void markWent(c)}>
                    Save visit
                  </Action>
                  <Action secondary onPress={() => setWentId('')}>
                    Cancel
                  </Action>
                </View>
              ) : (
                <Action
                  secondary
                  icon="check"
                  onPress={() => {
                    setWentOn(todayKey())
                    setWentId(c.id)
                  }}
                >
                  Went
                </Action>
              )}
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No check-ups yet</Text>
          <Small>Add one with your own name, how many months between visits, and the date you last went. Nothing is filled in for you.</Small>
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

function subtitle(c: Item, today: string) {
  const every = c.quantity ? everyLabel(c.quantity) : 'No interval'
  if (!isDateKey(c.until)) return `${every} · No next date`
  if (daysBetween(today, c.until) < 0) return `${every} · Date passed on ${longDate(c.until)}`
  const r = relativeDay(c.until, today)
  return `${every} · Due ${r === 'Today' || r === 'Tomorrow' ? r.toLowerCase() : `on ${r}`}`
}
