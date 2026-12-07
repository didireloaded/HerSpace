import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { Card, SectionTitle } from '@/kit'
import { checkInSummary, dateLabel, daysBetween, todayKey } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Screen } from '@/ui'

const short = (d: string) => dateLabel(d, { day: 'numeric', month: 'short' })

// Recorded periods and check-ins, newest first. Every row opens its edit form, which can delete it.
export default function CycleHistory() {
  const p = usePalette()
  const { periods, moods, profile } = useStore()
  if (!profile.spaces.cycle) return <SpaceOff title="Cycle history" space="My cycle" />
  const today = todayKey()
  const recorded = [...periods].sort((a, b) => b.start.localeCompare(a.start))
  const checkIns = [...moods].filter((m) => m.symptoms.length || m.flow).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <Screen>
      <View>
        <SectionTitle title="Recorded periods" />
        {recorded.length ? (
          <Card style={{ padding: 0, paddingVertical: space.xs }}>
            {recorded.map((x, i) => {
              const length = x.end ? daysBetween(x.start, x.end) + 1 : 0
              const title = x.end ? `${short(x.start)} – ${short(x.end)}` : `Started ${short(x.start)}`
              const meta = x.end ? `${length} ${length === 1 ? 'day' : 'days'}` : x.start <= today ? 'Ongoing' : ''
              return (
                <Pressable
                  key={x.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${title}, ${meta}. Edit`}
                  onPress={() => router.push({ pathname: '/period', params: { id: x.id } })}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.m,
                    minHeight: 64,
                    paddingHorizontal: space.l,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: p.line,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Icon name="droplet" size={18} color={p.accent} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[type.rowTitle, { color: p.ink }]}>{title}</Text>
                    {meta ? <Text style={[type.small, { color: p.muted }]}>{meta}</Text> : null}
                  </View>
                  <Icon name="right" size={18} color={p.muted} />
                </Pressable>
              )
            })}
          </Card>
        ) : (
          <Card>
            <Text style={[type.body, { color: p.muted }]}>No periods logged yet.</Text>
          </Card>
        )}
      </View>

      <View>
        <SectionTitle title="Symptoms and flow" />
        {checkIns.length ? (
          <Card style={{ padding: 0, paddingVertical: space.xs }}>
            {checkIns.map((m, i) => (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={`${dateLabel(m.date)}: ${checkInSummary(m)}. Edit`}
                onPress={() => router.push({ pathname: '/mood', params: { id: m.id } })}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.m,
                  minHeight: 64,
                  paddingHorizontal: space.l,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: p.line,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <View style={{ width: 52 }}>
                  <Text style={[type.rowTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{dateLabel(m.date, { day: 'numeric' })}</Text>
                  <Text style={[type.small, { color: p.muted, fontSize: 12 }]}>{dateLabel(m.date, { month: 'short' })}</Text>
                </View>
                <Text style={[type.body, { flex: 1, color: p.ink }]}>{checkInSummary(m)}</Text>
                <Icon name="right" size={18} color={p.muted} />
              </Pressable>
            ))}
          </Card>
        ) : (
          <Card>
            <Text style={[type.body, { color: p.muted }]}>No symptoms or flow logged yet.</Text>
          </Card>
        )}
      </View>

      <Text style={[type.small, { color: p.muted }]}>
        Dates here are only what you recorded. Her Space doesn’t estimate or predict. You can export everything from Settings.
      </Text>
    </Screen>
  )
}
