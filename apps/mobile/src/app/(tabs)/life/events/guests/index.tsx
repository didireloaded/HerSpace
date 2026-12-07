import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { StatusChip } from '@/kit'
import { itemsIn, longDate, isDateKey, plural } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Chip, Empty, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small, TextAction } from '@/ui'

type Reply = 'all' | 'invited' | 'yes' | 'no' | 'maybe'
const replyLabels: Record<Exclude<Reply, 'all'>, string> = { invited: 'Invited', yes: 'Yes', no: 'No', maybe: 'Maybe' }

// EVENT-06 and EVENT-07 guest list and reply tracker. You record replies yourself. Nothing is sent to guests and no invitations go out.
export default function Guests() {
  const p = usePalette()
  const params = useLocalSearchParams<{ occasion?: string }>()
  const { status, reload, projects, items } = useStore()
  const [picked, setPicked] = useState(params.occasion ?? '')
  const [reply, setReply] = useState<Reply>('all')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Guest list' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Guest list' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const occasions = projects.filter((x) => x.kind === 'occasion' && !x.archived)
  if (!occasions.length)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Guest list' }} />
        <Empty icon="people" title="Add an occasion first" text="Guests belong to an occasion. Add one under projects, then come back to list who is coming. Nothing is filled in for you." />
      </Screen>
    )

  const occasion = occasions.find((o) => o.id === picked) ?? occasions[0]
  const all = itemsIn(items, 'guest')
    .filter((g) => g.refId === occasion.id)
    .sort((a, b) => a.name.localeCompare(b.name))
  const count = (s: string) => all.filter((g) => g.status === s).length
  const party = (list: typeof all) => list.reduce((n, g) => n + (g.quantity ?? 1), 0)
  const list = reply === 'all' ? all : all.filter((g) => g.status === reply)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Guest list' }} />
      <PrivacyNote>Nothing is sent to guests and no invitations go out. You note each reply yourself. No phone numbers or emails are kept.</PrivacyNote>

      <View style={{ gap: space.s }}>
        <Text style={[type.small, { color: p.muted }]}>Occasion</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {occasions.map((o) => (
            <Chip key={o.id} label={o.title || 'Untitled occasion'} selected={o.id === occasion.id} onPress={() => setPicked(o.id)} />
          ))}
        </View>
        {isDateKey(occasion.date) ? <Small>{longDate(occasion.date)}</Small> : null}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        <StatusChip label="All" count={all.length} selected={reply === 'all'} onPress={() => setReply('all')} />
        {(Object.keys(replyLabels) as (keyof typeof replyLabels)[]).map((s) => (
          <StatusChip key={s} label={replyLabels[s]} count={count(s)} selected={reply === s} onPress={() => setReply(s)} />
        ))}
      </View>

      <View style={{ gap: space.xs }}>
        <Text style={[type.small, { color: p.muted }]}>Totals from the guests you entered</Text>
        <Text style={[type.rowTitle, { color: p.ink, fontVariant: ['tabular-nums'] }]}>
          {plural(all.length, 'guest')}, party size {party(all)}
        </Text>
        <Text style={[type.small, { color: p.muted, fontVariant: ['tabular-nums'] }]}>
          Yes {party(all.filter((g) => g.status === 'yes'))} · Maybe {party(all.filter((g) => g.status === 'maybe'))} · No {party(all.filter((g) => g.status === 'no'))} · Invited, no reply {party(all.filter((g) => g.status === 'invited'))}
        </Text>
      </View>

      <Action icon="plus" onPress={() => router.push(`/life/events/guests/edit?occasion=${occasion.id}` as Href)}>
        Add guest
      </Action>
      {all.length ? (
        <TextAction onPress={() => router.push(`/life/events/guests/tables?occasion=${occasion.id}` as Href)}>Seating by table</TextAction>
      ) : null}

      {list.length ? (
        <ListGroup>
          {list.map((g) => (
            <Row
              key={g.id}
              icon="user"
              title={g.name || 'Unnamed guest'}
              subtitle={[
                g.status in replyLabels ? replyLabels[g.status as keyof typeof replyLabels] : 'No reply noted',
                `party of ${g.quantity ?? 1}`,
                g.fields.table ? `table ${g.fields.table}` : 'no table',
              ].join(' · ')}
              onPress={() => router.push(`/life/events/guests/edit?occasion=${occasion.id}&id=${g.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'No guests with this reply' : 'No guests yet'}</Text>
          <Small>{all.length ? 'Change the reply filter to see the others.' : 'Add each guest and their party size. Nothing is filled in for you.'}</Small>
        </View>
      )}
    </Screen>
  )
}
