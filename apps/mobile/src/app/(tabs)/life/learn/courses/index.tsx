import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { courseCollection, courseStatuses, courseStatusLabels, isCourseKind, lessonProgress, statusOf, type CourseStatus } from '@/features/courses'
import { StatusChip } from '@/kit'
import { isDateKey, itemsIn, longDate, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, ProgressBar, Row, Screen, Small } from '@/ui'

// LEARN-07 online course organiser and LEARN-12 workshop and class tracker. Lists what she typed in. Nothing is fetched from course sites, and no streaks or deadlines are made up.
export default function Courses() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [filter, setFilter] = useState<CourseStatus>('active')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Courses and classes' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Courses and classes' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = itemsIn(items, courseCollection)
  const count = (s: CourseStatus) => all.filter((i) => statusOf(i) === s).length
  const list = all.filter((i) => statusOf(i) === filter).sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Courses and classes' }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        {courseStatuses.map((s) => (
          <StatusChip key={s} label={courseStatusLabels[s]} count={count(s)} selected={filter === s} onPress={() => setFilter(s)} />
        ))}
      </View>

      <Action icon="plus" onPress={() => router.push('/life/learn/courses/edit' as Href)}>
        Add a course or class
      </Action>

      {list.length ? (
        <ListGroup>
          {list.map((i) => {
            const progress = lessonProgress(i)
            return (
              <Row
                key={i.id}
                icon="tasks"
                title={i.name || 'Untitled course'}
                subtitle={subtitle(i, progress)}
                onPress={() => router.push(`/life/learn/courses/edit?id=${i.id}` as Href)}
                right={
                  progress ? (
                    <View style={{ width: 64 }}>
                      <ProgressBar value={progress.fraction} label={`${i.name || 'Course'}: lesson ${progress.done} of ${progress.total}`} />
                    </View>
                  ) : undefined
                }
              />
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>
            {all.length ? `Nothing ${courseStatusLabels[filter].toLowerCase()}` : 'No courses or classes yet'}
          </Text>
          <Small>
            {all.length
              ? 'Change a course’s status on its page and it moves here.'
              : 'Add an online course, workshop or class you are taking or plan to. Nothing is filled in for you, and nothing is checked on any course site.'}
          </Small>
        </View>
      )}
      <Small>Do not store course site logins here.</Small>
    </Screen>
  )
}

function subtitle(i: Item, progress: ReturnType<typeof lessonProgress>) {
  const parts: string[] = []
  if (isCourseKind(i.fields.kind ?? '')) parts.push(i.fields.kind)
  if (i.fields.provider) parts.push(i.fields.provider)
  if (progress) parts.push(`Lesson ${progress.done} of ${progress.total}`)
  else if (i.quantity !== null && i.quantity > 0) parts.push(`${i.quantity} lesson${i.quantity === 1 ? '' : 's'} done`)
  if (isDateKey(i.date)) parts.push(`starts ${longDate(i.date)}`)
  if (i.amountMinor !== null) parts.push(formatMoney({ amountMinor: i.amountMinor, currency: i.currency }))
  return parts.join(' · ')
}

