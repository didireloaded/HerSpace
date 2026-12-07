import { router } from 'expo-router'
import { View } from 'react-native'
import { daysBetween, longDate, relativeDay, todayKey } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space } from '@/theme'
import { LinkRow } from '@/kit'
import { Action, Empty, ListGroup, Row, Screen, SectionHead, Small } from '@/ui'

// B09 Hair journey: a timeline of what you did, in your words.
export function HairJourneyBody() {
  const { hairLogs, hairStyles, plans } = useStore()
  const today = todayKey()
  const logs = [...hairLogs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  const lastWash = logs.find((l) => l.activity === 'Wash day')
  const next = plans.filter((p) => p.kind === 'appointment' && p.date >= today).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0]
  return (
    <>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <Action icon="plus" style={{ flex: 1 }} onPress={() => router.push('/hair-log')}>
          Log activity
        </Action>
        <Action secondary icon="image" style={{ flex: 1 }} onPress={() => router.push('/style/hair/inspiration')}>
          Inspiration
        </Action>
      </View>
      {(lastWash || next) && (
        <View style={{ gap: space.xs }}>
          {lastWash ? <Small>{`Last wash day: ${relativeDay(lastWash.date)} (${daysBetween(lastWash.date, today)} days ago)`}</Small> : null}
          {next ? <Small>{`Next appointment: ${next.title}, ${relativeDay(next.date)} at ${next.time}`}</Small> : null}
        </View>
      )}
      {logs.length ? (
        <View>
          <SectionHead title="Timeline" />
          <ListGroup>
            {logs.map((l) => {
              const style = hairStyles.find((s) => s.id === l.styleId)
              return (
                <Row
                  key={l.id}
                  icon="droplet"
                  title={l.activity}
                  subtitle={[longDate(l.date), style?.name, l.note].filter(Boolean).join(' · ')}
                  onPress={() => router.push({ pathname: '/hair-log', params: { id: l.id } })}
                />
              )
            })}
          </ListGroup>
        </View>
      ) : (
        <Empty icon="droplet" title="Start your hair journey" text="Log wash days, styles, treatments and trims to see your own routine over time." />
      )}
      <LinkRow icon="calendar" title="Appointments" onPress={() => router.push('/style/beauty/appointments')} />
    </>
  )
}

export default function HairJourney() {
  const { profile } = useStore()
  if (!profile.spaces.hair) return <SpaceOff title="Hair journey" space="Hair" />
  return (
    <Screen>
      <HairJourneyBody />
    </Screen>
  )
}
