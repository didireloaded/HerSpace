import { TabStack } from '@/nav'

// Deep links into this tab keep its main screen underneath, so Back always has somewhere to go.
export const unstable_settings = { initialRouteName: 'index' }

export default function Layout() {
  return <TabStack title="Today" bell titles={{ inbox: 'Notifications', customise: 'Customise Today' }} />
}
