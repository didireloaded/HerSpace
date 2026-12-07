import { router, Stack, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { peopleOf, relativeDay, todayKey, type Person } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// SOCIAL-01 Birthday calendar for friends and family you added by hand. Computed only from the dates you typed. No reminders, no contacts import.

export const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export const unknownYear = '0000'

export type Birthday = { month: number; day: number; year: number | null }

export function readBirthday(value: string): Birthday | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
  const longest = [31, leap(year === 0 ? 2000 : year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  if (month < 1 || month > 12 || day < 1 || day > longest[month - 1]) return null
  return { month, day, year: year === 0 ? null : year }
}

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
const pad = (n: number) => String(n).padStart(2, '0')

// The next time the birthday falls, from today. 29 February shows on 28 February in non-leap years.
export function nextBirthday(b: Birthday, today = todayKey()) {
  const startYear = Number(today.slice(0, 4))
  const on = (y: number) => {
    const day = b.month === 2 && b.day === 29 && !isLeap(y) ? 28 : b.day
    return `${String(y).padStart(4, '0')}-${pad(b.month)}-${pad(day)}`
  }
  let date = on(startYear)
  if (date < today) date = on(startYear + 1)
  const turning = b.year === null ? null : Number(date.slice(0, 4)) - b.year
  return { date, turning }
}

export function birthdayText(b: Birthday) {
  return `${b.day} ${monthNames[b.month - 1]}${b.year === null ? '' : ` ${b.year}`}`
}

export default function Birthdays() {
  const p = usePalette()
  const { status, reload, people } = useStore()

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Birthdays' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Birthdays' }} />
        <LoadingState rows={4} />
      </Screen>
    )

  const today = todayKey()
  const upcoming = peopleOf(people, 'friend')
    .map((person) => {
      const b = readBirthday(person.birthday)
      return b ? { person, b, next: nextBirthday(b, today) } : null
    })
    .filter((x): x is { person: Person; b: Birthday; next: ReturnType<typeof nextBirthday> } => x !== null)
    .sort((a, c) => a.next.date.localeCompare(c.next.date) || a.person.name.localeCompare(c.person.name))

  const groups: { key: string; title: string; rows: typeof upcoming }[] = []
  for (const entry of upcoming) {
    const key = entry.next.date.slice(0, 7)
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.rows.push(entry)
    else {
      const year = entry.next.date.slice(0, 4)
      const thisYear = year === today.slice(0, 4)
      groups.push({ key, title: `${monthNames[Number(key.slice(5)) - 1]}${thisYear ? '' : ` ${year}`}`, rows: [entry] })
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Birthdays' }} />
      <Small>Ordered from today, using the birthdays you typed in. People with a birthday on 29 February show on 28 February in years without one.</Small>
      {groups.length ? (
        groups.map((g) => (
          <View key={g.key} style={{ gap: space.s }}>
            <Text accessibilityRole="header" style={[type.section, { color: p.ink }]}>
              {g.title}
            </Text>
            <ListGroup>
              {g.rows.map(({ person, next }) => (
                <Row
                  key={person.id}
                  icon="calendar"
                  title={person.name || 'Unnamed'}
                  subtitle={`${relativeDay(next.date, today)}${next.turning !== null ? `, turning ${next.turning}` : ''}`}
                  onPress={() => router.push(`/life/people/${person.id}` as Href)}
                />
              ))}
            </ListGroup>
          </View>
        ))
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No birthdays yet</Text>
          <Small>Add a birthday when you save a person. Nothing is filled in for you and nothing is read from your contacts.</Small>
          <Action icon="plus" onPress={() => router.push('/life/people/edit' as Href)}>
            Add a person
          </Action>
        </View>
      )}
    </Screen>
  )
}
