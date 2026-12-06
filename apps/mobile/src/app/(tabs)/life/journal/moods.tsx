import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { addDays, dateLabel, moodLabels, moods, shortDate, todayKey, type Mood } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, ListGroup, Row, Screen, SectionHead, Small } from '@/ui'

const levels: Record<Mood, number> = { great: 5, good: 4, okay: 3, low: 2, hard: 1 }

// J05 Mood history. Shows what you recorded; days without a check-in are left empty, not zero.
export default function Moods() {
  const p = usePalette()
  const { moods: logs, entries, profile } = useStore()
  if (!profile.spaces.journal) return <SpaceOff title="Mood history" space="Private journal" />
  const today = todayKey()
  const all = [
    ...logs.map((m) => ({ id: m.id, date: m.date, mood: m.mood, note: m.note, from: 'check-in' as const })),
    ...entries.flatMap((e) => (e.mood ? [{ id: e.id, date: e.date, mood: e.mood, note: e.title, from: 'entry' as const }] : [])),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27))
  const recent = all.filter((m) => m.date >= days[0]!)
  const counts = moods.map((m) => ({ mood: m, count: recent.filter((r) => r.mood === m).length }))

  return (
    <Screen>
      <Action icon="plus" onPress={() => router.push('/mood')}>
        New check-in
      </Action>
      {all.length === 0 ? (
        <Empty icon="heart" title="No check-ins yet" text="Record how you feel and your history builds up here, only for you." />
      ) : (
        <>
          <View>
            <SectionHead title="Last four weeks" />
            <View
              accessible
              accessibilityLabel={`${recent.length} check-ins in the last 28 days. ${counts.filter((c) => c.count).map((c) => `${moodLabels[c.mood]}: ${c.count}`).join(', ')}`}
              style={{ flexDirection: 'row', alignItems: 'flex-end', height: 72, gap: 3 }}
            >
              {days.map((d) => {
                const dayLogs = recent.filter((r) => r.date === d)
                const level = dayLogs.length ? Math.max(...dayLogs.map((l) => levels[l.mood])) : 0
                return (
                  <View key={d} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
                    {level ? (
                      <View style={{ height: `${level * 20}%`, borderRadius: 3, backgroundColor: p.accent, opacity: 0.35 + level * 0.13 }} />
                    ) : (
                      <View style={{ height: 2, backgroundColor: p.line }} />
                    )}
                  </View>
                )
              })}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs }}>
              <Small>{shortDate(days[0]!)}</Small>
              <Small>Today</Small>
            </View>
            <Small style={{ marginTop: space.s }}>Taller bars are days you felt better. Empty days have no check-in.</Small>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.l }}>
            {counts.map((c) => (
              <View key={c.mood}>
                <Text style={[type.rowTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{c.count}</Text>
                <Small>{moodLabels[c.mood]}</Small>
              </View>
            ))}
          </View>
          <View>
            <SectionHead title="All check-ins" />
            <ListGroup>
              {all.map((m) => (
                <Row
                  key={`${m.from}-${m.id}`}
                  icon={m.from === 'entry' ? 'journal' : 'heart'}
                  tone="stone"
                  title={moodLabels[m.mood]}
                  subtitle={[dateLabel(m.date, { weekday: 'short', day: 'numeric', month: 'short' }), m.note].filter(Boolean).join(' · ')}
                  onPress={() =>
                    m.from === 'entry'
                      ? router.push({ pathname: '/life/journal/[id]', params: { id: m.id } })
                      : router.push({ pathname: '/mood', params: { id: m.id } })
                  }
                />
              ))}
            </ListGroup>
          </View>
        </>
      )}
      <Small>Her Space doesn’t diagnose or score moods. If you’re struggling, please talk to someone you trust or a health professional.</Small>
    </Screen>
  )
}
