import { router, useLocalSearchParams } from 'expo-router'
import { countLabels } from '@/exporter'
import { goBack } from '@/hooks'
import { useStore } from '@/store'
import { Action, Body, ListGroup, NotFoundState, Row, Screen, Small } from '@/ui'

// Z10 Export status
export default function ExportStatus() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { profile } = useStore()
  const record = profile.exports.find((e) => e.id === id)
  if (!record)
    return (
      <Screen>
        <NotFoundState what="export" onBack={goBack} />
      </Screen>
    )
  const rows = Object.entries(record.counts).filter(([, n]) => n > 0)
  return (
    <Screen>
      <Body>{`Created ${new Date(record.at).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })} as ${record.file}.`}</Body>
      <Small>Her Space doesn’t keep a copy. If you didn’t save it when the share sheet opened, create a new export.</Small>
      {rows.length ? (
        <ListGroup>
          {rows.map(([key, n]) => (
            <Row key={key} title={countLabels[key] ?? key} right={<Body muted>{String(n)}</Body>} />
          ))}
        </ListGroup>
      ) : (
        <Small>The export had your settings but no records.</Small>
      )}
      <Action onPress={() => router.dismissTo('/settings')}>Done</Action>
    </Screen>
  )
}
