import { Hub, saved } from '@/hub'
import { itemsIn, peopleOf } from '@/model'
import { useStore } from '@/store'

// BIZ overview. Business records sit in their own lists, apart from personal ones.
export default function Business() {
  const { items, people, docs } = useStore()
  return (
    <Hub
      title="My business"
      note="Kept apart from your personal lists. Nothing here is published or sent to anyone."
      rows={[
        { icon: 'tag', title: 'Products and services', subtitle: saved(itemsIn(items, 'biz-product').filter((x) => !x.done).length, 'listed'), href: '/life/business/catalogue' },
        { icon: 'people', title: 'Customers and clients', subtitle: saved(peopleOf(people, 'customer').length), href: '/life/business/customers' },
        { icon: 'package', title: 'Suppliers', subtitle: saved(peopleOf(people, 'supplier').length), href: '/life/business/suppliers' },
        { icon: 'chart', title: 'Income and expenses', subtitle: saved(itemsIn(items, 'biz-entry').length, 'entries'), href: '/life/business/money' },
        { icon: 'clock', title: 'Money owed to you', subtitle: saved(itemsIn(items, 'biz-owed').filter((x) => !x.done).length, 'waiting'), href: '/life/business/owed' },
        { icon: 'sliders', title: 'Pricing calculator', subtitle: saved(itemsIn(items, 'biz-price').length), href: '/life/business/pricing' },
        { icon: 'palette', title: 'Brand', subtitle: saved(docs.filter((d) => d.area === 'brand').length, 'assets'), href: '/life/business/brand' },
        { icon: 'calendar', title: 'Content', subtitle: saved(itemsIn(items, 'content').filter((x) => x.status !== 'archived').length, 'pieces'), href: '/life/content' },
      ]}
    />
  )
}
