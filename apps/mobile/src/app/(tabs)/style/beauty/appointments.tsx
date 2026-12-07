import { router } from 'expo-router'
import { View } from 'react-native'
import { todayKey } from '@/model'
import { Agenda } from '@/parts'
import { useStore } from '@/store'
import { LinkRow } from '@/kit'
import { Action, Screen, SectionHead } from '@/ui'

// B12 Beauty appointments. They are calendar events, so nothing is duplicated.
export default function Appointments() {
  const { plans } = useStore()
  const today = todayKey()
  const all = plans.filter((p) => p.kind === 'appointment').sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
  const upcoming = all.filter((p) => p.date >= today)
  const past = all.filter((p) => p.date < today).reverse().slice(0, 10)
  const open = (id: string) => router.push({ pathname: '/plan', params: { id } })
  return (
    <Screen>
      <Action icon="plus" onPress={() => router.push({ pathname: '/plan', params: { kind: 'appointment', day: today } })}>
        Add appointment
      </Action>
      <View>
        <SectionHead title="Upcoming" />
        <Agenda plans={upcoming} onPlan={(p) => open(p.id)} emptyText="Add your next salon, nails or treatment booking so it shows on Today." />
      </View>
      {past.length > 0 && (
        <View>
          <SectionHead title="Past" />
          <Agenda plans={past} onPlan={(p) => open(p.id)} />
        </View>
      )}
      <LinkRow
        icon="search"
        title="Find a provider"
        subtitle="Booking isn’t available yet"
        onPress={() => router.push({ pathname: '/release', params: { title: 'Beauty and hair', icon: 'scissors' } })}
      />
    </Screen>
  )
}
