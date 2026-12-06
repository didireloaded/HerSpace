import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { isDateKey, todayKey } from '@/model'
import { MonthCalendar } from '@/parts'
import { useStore } from '@/store'
import { Screen, TextAction } from '@/ui'

export default function Calendar() {
  const params = useLocalSearchParams<{ day?: string }>()
  const { plans, profile } = useStore()
  const [day, setDay] = useState(params.day && isDateKey(params.day) ? params.day : todayKey())
  const visible = profile.spaces.routines ? plans : plans.filter((plan) => plan.kind !== 'routine')
  return (
    <Screen>
      <MonthCalendar
        plans={visible}
        day={day}
        onDay={setDay}
        onPlan={(plan) => router.push({ pathname: '/plan', params: { id: plan.id } })}
        onAdd={() => router.push({ pathname: '/plan', params: { day } })}
      />
      <TextAction onPress={() => router.push({ pathname: '/planner/day', params: { day } })}>
        Open day agenda with tasks and outfits
      </TextAction>
    </Screen>
  )
}
