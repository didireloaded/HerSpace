import { TabStack } from '@/nav'

// Deep links into this tab keep its main screen underneath, so Back always has somewhere to go.
export const unstable_settings = { anchor: 'index' }

// Kitchen draws its own header with Back, so this stack must not add a second one above it.
export default function Layout() {
  return (
    <TabStack
      bare={['cycle/index', 'kitchen']}
      titles={{
        'cycle/history': 'Cycle history',
        goals: 'Personal goals',
        'projects/[kind]': 'Plans',
        'journal/index': 'Journal',
        'journal/[id]': 'Entry',
        'journal/moods': 'Mood history',
      }}
    />
  )
}
