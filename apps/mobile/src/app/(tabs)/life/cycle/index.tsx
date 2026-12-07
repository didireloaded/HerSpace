import { router } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from '@/icons'
import { Canvas, Card, CircleButton, DateRail, LinkRow, navClearance, StatusScrim } from '@/kit'
import { addDays, checkInSummary, cycleDay, dateLabel, readDate, todayKey, type MoodLog } from '@/model'
import { errorText, useStore } from '@/store'
import { gutter, space, type, usePalette } from '@/theme'
import { Action, FormError } from '@/ui'

// Semantic accent for recorded period days only. It is not a brand colour.
const periodTint = '#F4C9CF'
const periodInk = '#A8364C'

// T04 My cycle: what the user recorded, nothing predicted. The ring is a frame, not a score.
export default function MyCycle() {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const { periods, moods, profile, updateProfile } = useStore()
  const today = todayKey()
  const [day, setDay] = useState(today)
  const [error, setError] = useState('')
  const monday = addDays(day, -((readDate(day).getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
      <CircleButton icon="left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/life'))} />
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={[type.section, { color: p.ink, fontWeight: '500' }]}>
          My cycle
        </Text>
        <Text style={[type.small, { color: p.muted }]}>Private health space</Text>
      </View>
      {profile.spaces.cycle ? (
        <CircleButton icon="calendar" label="Calendar and history" onPress={() => router.push('/life/cycle/history')} />
      ) : null}
    </View>
  )

  const body = !profile.spaces.cycle ? (
    // Opt-in: nothing health-related is shown or stored until the user turns this on.
    <Card style={{ gap: space.m, alignItems: 'flex-start' }}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="lock" size={22} color={p.accent} />
      </View>
      <Text style={[type.cardTitle, { color: p.ink }]}>A private log, only if you want it</Text>
      <Text style={[type.small, { color: p.muted }]}>
        Record period dates, flow and symptoms. It stays on this phone, never appears on your lock screen and isn’t used to predict anything.
      </Text>
      <FormError message={error} />
      <Action
        onPress={() => {
          setError('')
          updateProfile((c) => ({ ...c, spaces: { ...c.spaces, cycle: true } })).catch((cause) =>
            setError(errorText(cause, 'Couldn’t turn it on. Try again.')),
          )
        }}
      >
        Turn on My cycle
      </Action>
    </Card>
  ) : (
    <Tracker day={day} today={today} periods={periods} checkIn={moods.find((m) => m.date === day)} />
  )

  return (
    <View style={{ flex: 1 }}>
      <Canvas />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + space.m, paddingHorizontal: gutter, paddingBottom: insets.bottom + navClearance, gap: space.xl }}
      >
        {header}
        {profile.spaces.cycle ? <DateRail days={week} value={day} onChange={setDay} today={today} /> : null}
        {body}
      </ScrollView>
      <StatusScrim />
    </View>
  )
}

function Tracker({
  day,
  today,
  periods,
  checkIn,
}: {
  day: string
  today: string
  periods: ReturnType<typeof useStore>['periods']
  checkIn: MoodLog | undefined
}) {
  const p = usePalette()
  const current = cycleDay(periods, day)
  const latest = [...periods].sort((a, b) => b.start.localeCompare(a.start))[0]
  const ongoing = latest && !latest.end && latest.start <= today ? latest : undefined
  // A day counts as a period day only inside a recorded range; an ongoing one runs up to today.
  const onPeriod = periods.some((x) => x.start <= day && day <= (x.end || (x === ongoing ? today : x.start)))
  const size = 150

  return (
    <>
      <Card style={{ alignItems: 'center', gap: space.m, paddingVertical: space.xl }}>
        <Text style={[type.body, { color: p.ink, fontWeight: '500' }]}>Your recorded cycle</Text>
        <View
          accessible
          accessibilityLabel={current ? `Cycle day ${current.day}, based on your log` : 'No period logged before this day'}
          style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
        >
          <Svg width={size} height={size} style={{ position: 'absolute' }}>
            <Circle cx={size / 2} cy={size / 2} r={size / 2 - 7} stroke={current ? periodTint : p.sage} strokeWidth={12} fill="none" />
          </Svg>
          {current ? (
            <>
              <Text style={[type.small, { color: p.muted }]}>Cycle day</Text>
              <Text style={{ fontSize: 44, lineHeight: 50, fontWeight: '500', color: p.ink, fontVariant: ['tabular-nums'] }}>{current.day}</Text>
              <Text style={[type.small, { color: p.muted, fontSize: 12 }]}>Based on your log</Text>
            </>
          ) : (
            <>
              <Text style={{ fontSize: 34, lineHeight: 40, color: p.muted }}>–</Text>
              <Text style={[type.small, { color: p.muted, fontSize: 12 }]}>Nothing logged yet</Text>
            </>
          )}
        </View>
        {current ? (
          <View style={{ alignItems: 'center', gap: space.s }}>
            <Text style={[type.small, { color: p.muted }]}>{`Started ${dateLabel(current.start, { day: 'numeric', month: 'long' })}`}</Text>
            {onPeriod ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.m, paddingVertical: 4, borderRadius: 12, backgroundColor: periodTint }}>
                <Icon name="droplet" size={14} color={periodInk} />
                <Text style={{ fontSize: 13, fontWeight: '600', color: periodInk }}>Recorded period day</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={[type.small, { color: p.muted, textAlign: 'center' }]}>Log the day your period starts to see your cycle day here.</Text>
        )}
      </Card>

      {ongoing ? (
        <Action onPress={() => router.push({ pathname: '/period', params: { id: ongoing.id, end: day >= ongoing.start && day <= today ? day : today } })}>Log period end</Action>
      ) : (
        <Action onPress={() => router.push({ pathname: '/period', params: { start: day <= today ? day : today } })}>Log period</Action>
      )}

      <View style={{ gap: space.m }}>
        <Text accessibilityRole="header" style={[type.section, { color: p.ink, fontWeight: '500' }]}>
          How are you feeling?
        </Text>
        <LinkRow
          icon="heart"
          title={checkIn ? checkInSummary(checkIn) : 'Add symptoms and mood'}
          subtitle={checkIn ? (day === today ? 'Today’s check-in' : dateLabel(day, { weekday: 'long', day: 'numeric', month: 'short' })) : undefined}
          onPress={() =>
            checkIn ? router.push({ pathname: '/mood', params: { id: checkIn.id } }) : router.push({ pathname: '/mood', params: { date: day } })
          }
        />
        <LinkRow icon="calendar" title="Calendar and history" onPress={() => router.push('/life/cycle/history')} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
        <Text style={[type.small, { flex: 1, color: p.muted }]}>Your logs stay private by default.</Text>
        <Icon name="lock" size={16} color={p.muted} />
      </View>
    </>
  )
}
