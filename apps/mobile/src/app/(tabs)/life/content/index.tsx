import { Hub, saved } from '@/hub'
import { itemsIn } from '@/model'
import { useStore } from '@/store'

// CONTENT overview. Nothing here posts to or reads from any platform.
export default function Content() {
  const { items } = useStore()
  return (
    <Hub
      title="Content"
      note="Planning only. Nothing is posted, scheduled or imported."
      rows={[
        { icon: 'calendar', title: 'Ideas and calendar', subtitle: saved(itemsIn(items, 'content').filter((x) => x.status !== 'archived').length, 'pieces'), href: '/life/content/ideas' },
        { icon: 'flag', title: 'Brand campaigns', subtitle: saved(itemsIn(items, 'campaign').length), href: '/life/content/campaigns' },
        { icon: 'camera', title: 'Shot lists', subtitle: saved(itemsIn(items, 'shotlist').length), href: '/life/content/shots' },
        { icon: 'chart', title: 'Numbers you noted', subtitle: saved(itemsIn(items, 'metric').length, 'entries'), href: '/life/content/numbers' },
        { icon: 'image', title: 'Inspiration boards', subtitle: saved(itemsIn(items, 'inspiration').length, 'images'), href: '/life/boards' },
      ]}
    />
  )
}
