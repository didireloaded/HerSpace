import { Hub, saved } from '@/hub'
import { itemsIn, peopleOf, docsIn } from '@/model'
import { useStore } from '@/store'

// TRAVEL overview. Trips themselves live under Trips on My Life.
export default function Travel() {
  const { items, people, docs } = useStore()
  return (
    <Hub
      title="Travel"
      note="Your own notes about bookings made elsewhere. Nothing here books, checks or changes a booking."
      rows={[
        { icon: 'calendar', title: 'Reservations', subtitle: saved(itemsIn(items, 'reservation').length), href: '/life/reservations' },
        { icon: 'lock', title: 'Travel documents', subtitle: saved(docsIn(docs, 'travel').length), href: '/life/travel/documents' },
        { icon: 'bag', title: 'Trip expenses', subtitle: saved(itemsIn(items, 'trip-expense').length, 'recorded'), href: '/life/travel/expenses' },
        { icon: 'phone', title: 'Trip contacts', subtitle: saved(peopleOf(people, 'trip-contact').length), href: '/life/travel/contacts' },
        { icon: 'compass', title: 'Places to go', subtitle: saved(itemsIn(items, 'place').filter((x) => !x.done).length, 'on your list'), href: '/life/travel/places' },
        { icon: 'star', title: 'Loyalty programmes', subtitle: saved(itemsIn(items, 'programme').length), href: '/life/money/loyalty' },
      ]}
    />
  )
}
