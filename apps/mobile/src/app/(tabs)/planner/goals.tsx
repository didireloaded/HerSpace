import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { relativeDay } from '@/model'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Chip, Empty, ProgressBar, Screen, Small } from '@/ui'

// L03 Personal goals. Progress is the share of milestones you’ve checked off.
export default function Goals() {
  const p = usePalette()
  const { projects, profile } = useStore()
  const [archived, setArchived] = useState(false)
  if (!profile.spaces.goals) return <SpaceOff title="Personal goals" space="Goals" />
  const goals = projects
    .filter((g) => g.kind === 'goal' && g.archived === archived)
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
  return (
    <Screen>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <Chip label="Active" selected={!archived} onPress={() => setArchived(false)} />
        <Chip label="Archived" selected={archived} onPress={() => setArchived(true)} />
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
              <Pressable
                key={g.id}
                accessibilityRole="button"
                accessibilityLabel={`${g.title}. ${total ? `${done} of ${total} milestones done` : 'No milestones'}${g.date ? `. Target ${relativeDay(g.date)}` : ''}`}
                onPress={() => router.push({ pathname: '/project', params: { kind: 'goal', id: g.id } })}
                style={({ pressed }) => ({
                  padding: space.l,
                  gap: space.s,
                  borderRadius: radius.control,
                  borderWidth: 1,
                  borderColor: p.line,
                  backgroundColor: pressed ? p.fill : p.surface,
                })}
              >
                <Text style={[type.rowTitle, { color: p.ink }]}>{g.title}</Text>
                {g.target ? <Small>{g.target}</Small> : null}
                {total ? <ProgressBar value={done / total} label={`${g.title} progress`} /> : null}
                <Small>
                  {[
                    total ? `${done} of ${total} milestones` : 'No milestones yet',
                    g.date ? `Target ${relativeDay(g.date)}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Small>
                {next ? <Small>Next: {next.label}{next.date ? ` by ${relativeDay(next.date)}` : ''}</Small> : null}
              </Pressable>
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
