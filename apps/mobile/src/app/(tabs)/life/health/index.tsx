import { Hub, saved } from '@/hub'
import { itemsIn, peopleOf } from '@/model'
import { useStore } from '@/store'

// HEALTH overview. Shows counts only: no health detail appears on this screen.
export default function Health() {
  const { items, people } = useStore()
  return (
    <Hub
      title="Health"
      note="Contacts and reminders only. Her Space does not give medical advice."
      rows={[
        { icon: 'people', title: 'Healthcare providers', subtitle: saved(peopleOf(people, 'health-provider').length), href: '/life/health/providers' },
        { icon: 'bell', title: 'Check-up reminders', subtitle: saved(itemsIn(items, 'checkup').length, 'set'), href: '/life/health/checkups' },
      ]}
    />
  )
}
