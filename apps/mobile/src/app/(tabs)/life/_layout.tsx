import { TabStack } from '@/nav'

export default function Layout() {
  return (
    <TabStack
      title="My Life"
      titles={{
        goals: 'Personal goals',
        'projects/[kind]': 'Plans',
        'journal/index': 'Journal',
        'journal/[id]': 'Entry',
        'journal/moods': 'Mood history',
      }}
    />
  )
}
