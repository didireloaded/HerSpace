import { router, Stack, type Href } from 'expo-router'
import { type IconName } from '@/icons'
import { useStore } from '@/store'
import { ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

export type HubRow = { icon: IconName; title: string; subtitle: string; href: string }

// "3 saved" or "None yet": the one number a hub row shows, counted from her own records.
export const saved = (n: number, word = 'saved') => (n ? `${n} ${word}` : 'None yet')

// A section overview: one row per list, each with its own count. Shows nothing until the library has loaded.
export function Hub({ title, note, rows }: { title: string; note?: string; rows: HubRow[] }) {
  const { status, reload } = useStore()
  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      {status.state === 'error' ? (
        <ErrorState message={status.message} onRetry={reload} />
      ) : status.state === 'loading' ? (
        <LoadingState rows={rows.length} />
      ) : (
        <>
          <ListGroup>
            {rows.map((r) => (
              <Row key={r.href} icon={r.icon} title={r.title} subtitle={r.subtitle} onPress={() => router.push(r.href as Href)} />
            ))}
          </ListGroup>
          {note ? <Small>{note}</Small> : null}
        </>
      )}
    </Screen>
  )
}
