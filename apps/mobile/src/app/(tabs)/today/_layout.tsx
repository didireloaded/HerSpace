import { TabStack } from '@/nav'

export default function Layout() {
  return (
    <TabStack
      title="Today"
      quickAdd
      titles={{ calendar: 'My calendar', day: 'Day agenda', tasks: 'Tasks and habits', inbox: 'Notifications', customise: 'Customise Today' }}
    />
  )
}
