import { Empty, Screen, Small } from '@/ui'

// Z08 Shared access
export default function Sharing() {
  return (
    <Screen>
      <Empty icon="people" title="Nothing is shared" text="Nobody else can see anything in your space. Sharing a single item with someone you choose will come with accounts." />
      <Small>When sharing is available, every grant will be listed here and you’ll be able to stop it at any time.</Small>
    </Screen>
  )
}
