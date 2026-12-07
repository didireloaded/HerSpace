import { Hub, saved } from '@/hub'
import { itemsIn, peopleOf } from '@/model'
import { useStore } from '@/store'

// EVENT overview. Occasions themselves live under Occasions on My Life.
export default function Events() {
  const { items, people } = useStore()
  return (
    <Hub
      title="Event planning"
      note="Add an occasion first, then plan it here. Nothing is sent to guests or vendors."
      rows={[
        { icon: 'user', title: 'Guest lists', subtitle: saved(itemsIn(items, 'guest').length, 'guests'), href: '/life/events/guests' },
        { icon: 'chart', title: 'Budget', subtitle: saved(itemsIn(items, 'event-cost').length, 'cost lines'), href: '/life/events/budget' },
        { icon: 'people', title: 'People helping', subtitle: saved(peopleOf(people, 'party').length), href: '/life/events/party' },
        { icon: 'settings', title: 'Vendors', subtitle: saved(peopleOf(people, 'vendor').length), href: '/life/events/vendors' },
        { icon: 'tag', title: 'Gift list', subtitle: saved(itemsIn(items, 'registry').length, 'gifts'), href: '/life/events/registry' },
        { icon: 'image', title: 'Photo albums', subtitle: saved(itemsIn(items, 'event-photo').length, 'photos'), href: '/life/events/album' },
      ]}
    />
  )
}
