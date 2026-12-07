import { router, Stack, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { stripMeta, useToggleTask } from '@/hooks'
import { addDays, dateLabel, isDateKey, plansOn, taskDoneOn, taskDueOn, todayKey } from '@/model'
import { Agenda, TaskList } from '@/parts'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Empty, IconButton, ListGroup, Row, Screen, SectionHead, Small } from '@/ui'

// T05 Day agenda: everything on one day from every enabled space.
export default function DayAgenda() {
  const params = useLocalSearchParams<{ day?: string }>()
  const day = params.day && isDateKey(params.day) ? params.day : todayKey()
  const { plans, tasks, outfitPlans, outfits, profile, save, notify } = useStore()
  const toggle = useToggleTask(day)
  const visible = profile.spaces.routines ? plans : plans.filter((p) => p.kind !== 'routine')
  const events = plansOn(visible, day)
  const due = tasks.filter((t) => taskDueOn(t, day))
  const open = due.filter((t) => !taskDoneOn(t, day))
  const done = due.filter((t) => taskDoneOn(t, day))
  const looks = profile.spaces.wardrobe ? outfitPlans.filter((o) => o.date === day) : []

  function go(offset: number) {
    router.setParams({ day: addDays(day, offset) })
  }

  async function reschedule(kind: 'plan' | 'task', id: string) {
    try {
      if (kind === 'plan') {
        const plan = plans.find((p) => p.id === id)
        if (!plan) return
        await save('plan', { ...stripMeta(plan), date: addDays(plan.date, 1) }, id)
      } else {
        const task = tasks.find((t) => t.id === id)
        if (!task) return
        await save('task', { ...stripMeta(task), due: addDays(day, 1) }, id)
      }
      notify('Moved to the next day')
    } catch (cause) {
      notify(errorText(cause, 'Couldn’t move it. Try again.'), true)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: dateLabel(day, { weekday: 'short', day: 'numeric', month: 'short' }) }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="left" label="Previous day" onPress={() => go(-1)} />
        <SectionHead title={dateLabel(day)} />
        <IconButton icon="right" label="Next day" onPress={() => go(1)} />
      </View>

      <View>
        <SectionHead title="Events" />
        <Agenda plans={events} onPlan={(p) => router.push({ pathname: '/plan', params: { id: p.id } })} emptyText="Nothing planned on this day." />
        {events.length > 0 && (
          <ListGroup>
            {events.map((e) => (
              <Row key={e.id} title={`Move “${e.title}” to the next day`} onPress={() => void reschedule('plan', e.id)} />
            ))}
          </ListGroup>
        )}
        <Action icon="plus" style={{ marginTop: space.l }} onPress={() => router.push({ pathname: '/plan', params: { day } })}>
          Add event
        </Action>
      </View>

      <View>
        <SectionHead title="To do" />
        <TaskList
          tasks={open}
          day={day}
          onToggle={toggle}
          onEdit={(t) => router.push({ pathname: '/task', params: { id: t.id } })}
          emptyTitle="Nothing to do"
          emptyText="Tasks due on this day and habits that repeat here show up here."
        />
        {open.filter((t) => t.repeat === 'none').length > 0 && (
          <ListGroup>
            {open
              .filter((t) => t.repeat === 'none')
              .map((t) => (
                <Row key={t.id} title={`Move “${t.title}” to the next day`} onPress={() => void reschedule('task', t.id)} />
              ))}
          </ListGroup>
        )}
      </View>

      {done.length > 0 && (
        <View>
          <SectionHead title="Done" />
          <TaskList tasks={done} day={day} onToggle={toggle} onEdit={(t) => router.push({ pathname: '/task', params: { id: t.id } })} />
        </View>
      )}

      {profile.spaces.wardrobe && (
        <View>
          <SectionHead title="Outfits" />
          {looks.length ? (
            <ListGroup>
              {looks.map((l) => {
                const outfit = outfits.find((o) => o.id === l.outfitId)
                return (
                  <Row
                    key={l.id}
                    icon="layers"
                    title={outfit?.name ?? 'Removed outfit'}
                    subtitle={l.note || undefined}
                    onPress={() => outfit && router.push({ pathname: '/style/outfits/[id]', params: { id: outfit.id } }, { withAnchor: true })}
                  />
                )
              })}
            </ListGroup>
          ) : (
            <Empty icon="layers" title="No look planned" text="Plan an outfit for this day from your saved looks.">
              <Action secondary onPress={() => router.push({ pathname: '/outfit-plan', params: { day } })}>
                Plan a look
              </Action>
            </Empty>
          )}
        </View>
      )}
      <Small>Times are shown in {profile.timeZone.replace('_', ' ')} time.</Small>
    </Screen>
  )
}
