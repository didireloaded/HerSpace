import { router } from 'expo-router'
import { useStore } from '@/store'
import { Body, ListGroup, PrivacyNote, Row, Screen, SectionHead } from '@/ui'

// Z01 Profile and settings. No private counts or previews here.
export default function Settings() {
  const { profile } = useStore()
  return (
    <Screen>
      <Body muted>{`${profile.name ? `${profile.name}’s space` : 'Your space'} lives on this phone. There’s no account yet.`}</Body>
      <SectionHead title="You" />
      <ListGroup boxed>
        <Row icon="user" title="Your profile" subtitle="Name, time zone and season" onPress={() => router.push('/settings/profile')} />
        <Row icon="settings" title="Manage spaces" subtitle="What appears in Her Space" onPress={() => router.push('/spaces')} />
        <Row icon="sliders" title="Customise Today" subtitle="Order and hide sections" onPress={() => router.push('/today/customise')} />
        <Row icon="palette" title="Appearance" subtitle="Light, dark or match your phone" onPress={() => router.push('/settings/appearance')} />
        <Row icon="bell" title="Notifications" subtitle="Reminders and quiet hours" onPress={() => router.push('/settings/notifications')} />
      </ListGroup>
      <SectionHead title="Privacy and security" />
      <ListGroup boxed>
        <Row icon="lock" title="Security" subtitle="App lock" onPress={() => router.push('/settings/security')} />
        <Row icon="shield" title="Privacy and consent" subtitle="What you’ve agreed to" onPress={() => router.push('/settings/privacy')} />
        <Row icon="people" title="Shared access" subtitle="Who can see what" onPress={() => router.push('/settings/sharing')} />
        <Row icon="download" title="Export my data" subtitle="A copy of your records" onPress={() => router.push('/settings/export')} />
        <Row icon="trash" title="Delete my data" subtitle="Erase Her Space from this phone" onPress={() => router.push('/settings/delete')} />
      </ListGroup>
      <SectionHead title="More" />
      <ListGroup boxed>
        <Row icon="star" title="Membership" subtitle="Plans and billing" onPress={() => router.push('/settings/membership')} />
        <Row icon="help" title="Help" subtitle="How Her Space works" onPress={() => router.push('/settings/help')} />
      </ListGroup>
      <PrivacyNote>Your records are stored only on this phone.</PrivacyNote>
    </Screen>
  )
}
