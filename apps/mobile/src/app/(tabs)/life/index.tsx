import { router } from 'expo-router'
import { planner } from '@/model'
import { useStore } from '@/store'
import { Body, ListGroup, Row, Screen } from '@/ui'

// L01 My Life. Shows enabled spaces only, with no counts from private spaces.
export default function MyLife() {
  const { profile } = useStore()
  return (
    <Screen>
      <Body muted>Your plans, tasks and private spaces.</Body>
      <ListGroup>
        <Row icon="calendar" title="Calendar" subtitle="Events and appointments" onPress={() => router.push('/today/calendar')} />
        <Row icon="tasks" title="Tasks and habits" subtitle="Your personal checklist" onPress={() => router.push('/today/tasks')} />
        {profile.spaces.goals ? (
          <Row icon="target" title="Personal goals" subtitle="Milestones at your own pace" onPress={() => router.push('/life/goals')} />
        ) : null}
        {(['trip', 'occasion'] as const).map((kind) => (
          <Row
            key={kind}
            icon={planner[kind].icon}
            title={planner[kind].page}
            subtitle={planner[kind].detail}
            onPress={() => router.push({ pathname: '/life/projects/[kind]', params: { kind } })}
          />
        ))}
        {profile.spaces.journal ? (
          <Row icon="journal" tone="stone" title="Journal" subtitle="Private notes and voice notes" onPress={() => router.push('/life/journal')} />
        ) : null}
        {profile.spaces.journal ? (
          <Row icon="heart" tone="stone" title="Mood history" subtitle="Your own check-ins" onPress={() => router.push('/life/journal/moods')} />
        ) : null}
        <Row icon="settings" title="Manage spaces" subtitle="Turn spaces on or off" onPress={() => router.push('/spaces')} />
      </ListGroup>
    </Screen>
  )
}
