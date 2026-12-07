import { Hub, saved } from '@/hub'
import { docsIn, itemsIn, peopleOf } from '@/model'
import { useStore } from '@/store'

// CAREER overview. Salary shows no figure here: amounts open only after the phone's own check.
export default function Work() {
  const { items, people, docs } = useStore()
  const open = itemsIn(items, 'application').filter((a) => a.status !== 'closed').length
  return (
    <Hub
      title="Work"
      rows={[
        { icon: 'inbox', title: 'Job applications', subtitle: open ? `${open} open` : 'None open', href: '/life/work/applications' },
        { icon: 'sparkle', title: 'Achievements', subtitle: saved(itemsIn(items, 'achievement').length), href: '/life/work/achievements' },
        { icon: 'journal', title: 'Recommendations', subtitle: saved(docsIn(docs, 'recommendation').length), href: '/life/work/recommendations' },
        { icon: 'target', title: 'Courses and classes', subtitle: saved(itemsIn(items, 'course').length), href: '/life/learn/courses' },
        { icon: 'star', title: 'Certificates', subtitle: saved(docsIn(docs, 'certificate').length), href: '/life/work/certificates' },
        { icon: 'people', title: 'Professional contacts', subtitle: saved(peopleOf(people, 'professional').length), href: '/life/work/contacts' },
        { icon: 'lock', title: 'Salary history', subtitle: 'Private', href: '/life/work/salary' },
      ]}
    />
  )
}
