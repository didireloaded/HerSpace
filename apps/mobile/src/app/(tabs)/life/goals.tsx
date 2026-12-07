import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '@/icons'
import { Bar, Card, StatusChip } from '@/kit'
import { relativeDay } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, Screen, Small } from '@/ui'

// L03 Personal goals. Progress is the share of milestones you've checked off, nothing more.
export default function Goals() {
  const p = usePalette()
  const { projects, profile } = useStore()
  const [archived, setArchived] = useState(false)
  if (!profile.spaces.goals) return <SpaceOff title="Personal goals" space="Goals" />
  const all = projects.filter((g) => g.kind === 'goal')
  const goals = all.filter((g) => g.archived === archived).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
  return (
    <Screen>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <StatusChip label="Active" count={all.filter((g) => !g.archived).length} selected={!archived} onPress={() => setArchived(false)} />
        <StatusChip label="Archived" count={all.filter((g) => g.archived).length} selected={archived} onPress={() => setArchived(true)} />
      </View>
      <Action icon="plus" onPress={() => router.push({ pathname: '/project', params: { kind: 'goal' } })}>
        Add goal
      </Action>
      {goals.length ? (
        <View style={{ gap: space.m }}>
          {goals.map((g) => {
            const total = g.checklist.length
            const done = g.checklist.filter((c) => c.done).length
            const next = g.checklist.find((c) => !c.done)
            return (
              <Card
                key={g.id}
                label={`${g.title}. ${total ? `${done} of ${total} milestones done` : 'No milestones'}${g.date ? `. Target ${relativeDay(g.date)}` : ''}`}
                onPress={() => router.push({ pathname: '/project', params: { kind: 'goal', id: g.id } })}
                style={{ gap: space.m }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
                  <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="target" size={22} color={p.accent} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink }]}>
                      {g.title}
                    </Text>
                    {g.target || g.date ? <Small>{[g.target, g.date ? `by ${relativeDay(g.date)}` : ''].filter(Boolean).join(' ')}</Small> : null}
                  </View>
                  {total ? (
                    <Text style={[type.rowTitle, { color: p.accent, fontVariant: ['tabular-nums'] }]}>{`${done}/${total}`}</Text>
                  ) : null}
                </View>
                {total ? <Bar value={done / total} /> : null}
                {next ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
                    <Icon name="flag" size={15} color={p.muted} />
                    <Small style={{ flex: 1 }}>{`Next: ${next.label}${next.date ? `, ${relativeDay(next.date)}` : ''}`}</Small>
                  </View>
                ) : total ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
                    <Icon name="check" size={15} color={p.accent} />
                    <Small>Every milestone done</Small>
                  </View>
                ) : (
                  <Small>Add milestones to track progress.</Small>
                )}
              </Card>
            )
          })}
        </View>
      ) : (
        <Empty
          icon="target"
          title={archived ? 'No archived goals' : 'No goals yet'}
          text={archived ? 'Goals you archive stay here with their milestones.' : 'Set a goal in your own words and break it into steps that suit you.'}
        />
      )}
    </Screen>
  )
}
