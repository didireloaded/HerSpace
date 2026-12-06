import { TabStack } from '@/nav'

// Deep links into this tab keep its main screen underneath, so Back always has somewhere to go.
export const unstable_settings = { initialRouteName: 'index' }

export default function Layout() {
  return <TabStack title="Journal" titles={{ '[id]': 'Entry', moods: 'Mood history' }} />
}
