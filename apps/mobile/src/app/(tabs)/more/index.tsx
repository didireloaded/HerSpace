import { router } from 'expo-router'
import { useStore } from '@/store'
import { ListGroup, PrivacyNote, Row, Screen, SectionHead } from '@/ui'

// More: settings, and the parts of Her Space that aren't open yet. Each item lives only here.
export default function More() {
  const { profile } = useStore()
  return (
    <Screen>
      <ListGroup boxed>
        <Row
          icon="user"
          title={profile.name || 'Your profile'}
          subtitle="Profile, privacy, export and more"
          onPress={() => router.push('/settings')}
        />
        <Row icon="settings" title="Manage spaces" subtitle="What appears in Her Space" onPress={() => router.push('/spaces')} />
      </ListGroup>
      <SectionHead title="Coming later" />
      <ListGroup boxed>
        <Row icon="people" title="Connect" subtitle="Opt-in community" onPress={() => router.push('/more/connect')} />
        <Row icon="compass" title="Explore" subtitle="Services and opportunities near you" onPress={() => router.push('/more/explore')} />
      </ListGroup>
      <PrivacyNote>Your records are stored only on this phone.</PrivacyNote>
    </Screen>
  )
}
