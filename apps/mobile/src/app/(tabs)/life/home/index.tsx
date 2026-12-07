import { Hub, saved } from '@/hub'
import { itemsIn, peopleOf, todayKey } from '@/model'
import { useStore } from '@/store'

// HOME overview: belongings, supplies, meter readings, plants and the people she calls for the house.
export default function Home() {
  const { items, people } = useStore()
  const today = todayKey()
  const supplies = itemsIn(items, 'supply')
  const low = supplies.filter((s) => s.quantity !== null && s.fields.lowAt !== undefined && s.fields.lowAt !== '' && s.quantity <= Number(s.fields.lowAt)).length
  const plants = itemsIn(items, 'plant')
  const due = plants.filter((x) => x.until && x.until <= today).length
  return (
    <Hub
      title="Home"
      note="Everything here is typed in by you and stays on this phone."
      rows={[
        { icon: 'package', title: 'Furniture and appliances', subtitle: saved(itemsIn(items, 'home').length, 'listed'), href: '/life/home/inventory' },
        { icon: 'archive', title: 'Household supplies', subtitle: supplies.length ? (low ? `${low} running low` : `${supplies.length} tracked`) : 'None yet', href: '/life/home/supplies' },
        { icon: 'chart', title: 'Meter readings', subtitle: saved(itemsIn(items, 'reading').length, 'recorded'), href: '/life/home/meters' },
        { icon: 'droplet', title: 'Plants', subtitle: plants.length ? (due ? `${due} to water` : `${plants.length} plants`) : 'None yet', href: '/life/home/plants' },
        { icon: 'repeat', title: 'Cleaning schedule', subtitle: saved(itemsIn(items, 'chore').length, 'chores'), href: '/life/home/cleaning' },
        { icon: 'clock', title: 'Maintenance', subtitle: saved(itemsIn(items, 'maintenance').length, 'jobs'), href: '/life/home/maintenance' },
        { icon: 'settings', title: 'Service providers', subtitle: saved(peopleOf(people, 'provider').length), href: '/life/home/providers' },
        { icon: 'phone', title: 'Emergency contacts', subtitle: saved(peopleOf(people, 'emergency').length), href: '/life/home/contacts' },
      ]}
    />
  )
}
