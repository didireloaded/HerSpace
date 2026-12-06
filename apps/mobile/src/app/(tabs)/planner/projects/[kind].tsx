import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { dateLabel, isProjectKind, planner } from '@/model'
import { useStore } from '@/store'
import { Empty, ListGroup, Row, Screen, SectionHead, TextAction } from '@/ui'

export default function Projects() {
  const { kind } = useLocalSearchParams<{ kind: string }>()
  const { projects } = useStore()
  if (kind === 'goal') return <Redirect href="/planner/goals" />
  if (!isProjectKind(kind))
    return (
      <Screen>
        <Empty icon="alert" title="This page doesn’t exist" text="Go back and choose goals, trips or occasions." />
      </Screen>
    )
  const meta = planner[kind]
  const selected = projects
    .filter((project) => project.kind === kind)
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
  return (
    <Screen>
      <Stack.Screen options={{ title: meta.page }} />
      <View>
        <SectionHead title={`Your ${meta.page.toLowerCase()}`}>
          <TextAction icon="plus" onPress={() => router.push({ pathname: '/project', params: { kind } })}>
            {`New ${meta.single}`}
          </TextAction>
        </SectionHead>
        {selected.length ? (
          <ListGroup>
            {selected.map((project) => {
              const checked = project.checklist.filter((item) => item.done).length
              const progress = project.checklist.length
                ? `${checked} of ${project.checklist.length} checked`
                : 'No checklist yet'
              const when = project.date ? dateLabel(project.date, { day: 'numeric', month: 'short' }) : ''
              return (
                <Row
                  key={project.id}
                  icon={meta.icon}
                  title={project.title}
                  subtitle={[when, project.place, progress].filter(Boolean).join(' · ')}
                  onPress={() =>
                    router.push({ pathname: '/project', params: { kind, id: project.id } })
                  }
                />
              )
            })}
          </ListGroup>
        ) : (
          <Empty icon={meta.icon} title={`No ${meta.page.toLowerCase()} yet`} text={meta.empty} />
        )}
      </View>
    </Screen>
  )
}
