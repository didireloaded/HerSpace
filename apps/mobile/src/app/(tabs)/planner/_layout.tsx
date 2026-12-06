import { TabStack } from '@/nav'

// Deep links into this tab keep its main screen underneath, so Back always has somewhere to go.
export const unstable_settings = { initialRouteName: 'index' }

export default function Layout() {
  return (
    <TabStack
      title="Plan"
      titles={{
        calendar: 'Calendar',
        day: 'Day agenda',
        tasks: 'Tasks and habits',
        goals: 'Personal goals',
        'projects/[kind]': 'Plans',
      }}
    />
  )
}
