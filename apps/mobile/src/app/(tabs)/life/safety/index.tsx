import { Hub, saved } from '@/hub'
import { peopleOf } from '@/model'
import { useStore } from '@/store'

// SAFE overview. Lists only: the app does not alert, check in or share location.
export default function Safety() {
  const { people, profile } = useStore()
  const card = profile.extras.emergency ? 'Filled in' : 'Not filled in'
  return (
    <Hub
      title="Safety"
      note="These are lists you keep. Her Space does not contact anyone, send alerts or share your location."
      rows={[
        { icon: 'shield', title: 'Emergency information card', subtitle: card, href: '/life/safety/card' },
        { icon: 'people', title: 'Trusted contacts', subtitle: saved(peopleOf(people, 'trusted').length), href: '/life/safety/trusted' },
        { icon: 'phone', title: 'Household emergency contacts', subtitle: saved(peopleOf(people, 'emergency').length), href: '/life/home/contacts' },
      ]}
    />
  )
}
