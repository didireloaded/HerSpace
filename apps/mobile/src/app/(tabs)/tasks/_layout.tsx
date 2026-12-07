import { TabStack } from '@/nav'

// Deep links into this tab keep its main screen underneath, so Back always has somewhere to go.
export const unstable_settings = { anchor: 'index' }

export default function Layout() {
  return <TabStack titles={{ calendar: 'Calendar', day: 'Day agenda', all: 'All tasks and habits' }} />
}
