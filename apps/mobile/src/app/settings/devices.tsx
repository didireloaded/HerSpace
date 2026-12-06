import { Platform } from 'react-native'
import { ListGroup, Notice, Row, Screen } from '@/ui'

// Z06 Active devices. Without accounts, this phone is the only place your data exists.
export default function Devices() {
  return (
    <Screen>
      <ListGroup boxed>
        <Row icon="phone" title="This device" subtitle={Platform.OS === 'ios' ? 'iPhone or iPad' : Platform.OS === 'android' ? 'Android phone' : 'Web preview'} />
      </ListGroup>
      <Notice icon="lock" title="No other devices">
        Her Space isn’t connected to an account, so your records aren’t on any other device and there’s nothing to sign out of.
      </Notice>
    </Screen>
  )
}
