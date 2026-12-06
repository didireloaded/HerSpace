import { router } from 'expo-router'
import { planner } from '@/model'
import { useStore } from '@/store'
import { ListGroup, Row, Screen, SectionHead } from '@/ui'

// T03 Quick add: only spaces that are turned on.
export default function QuickAdd() {
  const { profile } = useStore()
  const { journal, wardrobe, routines, hair, goals } = profile.spaces
  return (
    <Screen>
      <ListGroup boxed>
        {journal ? <Row icon="journal" tone="stone" title="Journal entry" subtitle="Write a private note" onPress={() => router.replace('/entry')} /> : null}
        {wardrobe ? <Row icon="shirt" title="Plan a look" subtitle="Pick an outfit for a day" onPress={() => router.replace('/outfit-plan')} /> : null}
      </ListGroup>
      <SectionHead title="Plan" />
      <ListGroup boxed>
        <Row icon="calendar" title="Event" subtitle="Make time for something" onPress={() => router.replace('/plan')} />
        <Row icon="scissors" title="Appointment" subtitle="Salon, nails or any booking you made" onPress={() => router.replace({ pathname: '/plan', params: { kind: 'appointment' } })} />
        <Row icon="tasks" title="Task" subtitle="Add to your checklist" onPress={() => router.replace('/task')} />
        <Row icon="repeat" title="Habit" subtitle="Something you repeat" onPress={() => router.replace({ pathname: '/task', params: { repeat: 'daily' } })} />
        {goals ? <Row icon={planner.goal.icon} title="Goal" subtitle={planner.goal.detail} onPress={() => router.replace({ pathname: '/project', params: { kind: 'goal' } })} /> : null}
        <Row icon={planner.trip.icon} title="Trip" subtitle={planner.trip.detail} onPress={() => router.replace({ pathname: '/project', params: { kind: 'trip' } })} />
        <Row icon={planner.occasion.icon} title="Occasion" subtitle={planner.occasion.detail} onPress={() => router.replace({ pathname: '/project', params: { kind: 'occasion' } })} />
      </ListGroup>
      {journal ? (
        <>
          <SectionHead title="Journal" />
          <ListGroup boxed>
            <Row icon="mic" tone="stone" title="Voice note" subtitle="Record a private entry" onPress={() => router.replace('/record')} />
            <Row icon="heart" tone="stone" title="Mood check-in" subtitle="How you feel right now" onPress={() => router.replace('/mood')} />
          </ListGroup>
        </>
      ) : null}
      {wardrobe || routines || hair ? (
        <>
          <SectionHead title="Style" />
          <ListGroup boxed>
            {wardrobe ? <Row icon="shirt" title="Wardrobe item" subtitle="Add something you own" onPress={() => router.replace('/garment-add')} /> : null}
            {wardrobe ? <Row icon="layers" title="Outfit" subtitle="Put a look together" onPress={() => router.replace('/outfit')} /> : null}
            {routines ? <Row icon="sparkle" tone="lilac" title="Beauty routine" subtitle="Steps you follow" onPress={() => router.replace('/routine')} /> : null}
            {routines ? <Row icon="package" tone="lilac" title="Product" subtitle="Add to your shelf" onPress={() => router.replace('/product')} /> : null}
            {hair ? <Row icon="droplet" title="Hair activity" subtitle="Wash day, style or trim" onPress={() => router.replace('/hair-log')} /> : null}
          </ListGroup>
        </>
      ) : null}
    </Screen>
  )
}
