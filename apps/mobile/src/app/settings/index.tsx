import { router } from 'expo-router'
import { useAccount } from '@/account'
import { useStore } from '@/store'
import { Body, ListGroup, PrivacyNote, Row, Screen, SectionHead } from '@/ui'

// Z01 Profile and settings. No private counts or previews here.
export default function Settings() {
  const { profile } = useStore()
  const { account } = useAccount()
  const signedIn = account.state === 'signedIn' || account.state === 'unreachable'
  return (
    <Screen>
      <Body muted>{`${profile.name.trim() ? `${profile.name.trim()}’s space` : 'Your space'} lives on this phone.`}</Body>
      <SectionHead title="You" />
      <ListGroup boxed>
        <Row icon="user" title="Your profile" subtitle="Name, time zone and season" onPress={() => router.push('/settings/profile')} />
        <Row icon="fingerprint" title="Account" subtitle={signedIn ? 'Signed in' : 'Optional. Sign in with your email'} onPress={() => router.push('/settings/account')} />
        <Row icon="settings" title="Manage spaces" subtitle="What appears in Her Space" onPress={() => router.push('/spaces')} />
        <Row icon="sliders" title="Customise Today" subtitle="Order and hide sections" onPress={() => router.push('/today/customise', { withAnchor: true })} />
        <Row icon="bell" title="Notifications" subtitle="Reminders and quiet hours" onPress={() => router.push('/settings/notifications')} />
        <Row icon="flag" title="Personalisation" subtitle="Suggestions worked out on this phone" onPress={() => router.push('/settings/personalisation')} />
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
