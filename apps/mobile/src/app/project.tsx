import { Stack, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { isDateKey, isProjectKind, planner, type Project, type ProjectKind } from '@/model'
import { ReminderHint } from '@/reminder-hint'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import {
  Action,
  Checkbox,
  DateField,
  Field,
  FieldLabel,
  FormError,
  FormSheet,
  IconButton,
  Input,
  MoveButtons,
  NotFoundState,
  PrivacyNote,
  Screen,
  Small,
  TextAction,
  TimeField,
  moveItem,
} from '@/ui'

// L04 Goal editor, also used for trips and occasions.
export default function ProjectSheet() {
  const params = useLocalSearchParams<{ kind?: string; id?: string }>()
  const { projects } = useStore()
  const project = projects.find((item) => item.id === params.id)
  const kind = project?.kind ?? params.kind
  if ((params.id && !project) || !isProjectKind(kind))
    return (
      <Screen>
        <NotFoundState what="plan" onBack={goBack} />
      </Screen>
    )
  return <ProjectForm kind={kind} project={project} />
}

type Item = { key: number; label: string; done: boolean; date: string }

function ProjectForm({ kind, project }: { kind: ProjectKind; project?: Project }) {
  const { save, remove, notify } = useStore()
  const meta = planner[kind]
  const goal = kind === 'goal'
  const label = meta.single[0]!.toUpperCase() + meta.single.slice(1)
  const [title, setTitle] = useState(project?.title ?? '')
  const [date, setDate] = useState(project?.date ?? '')
  const [place, setPlace] = useState(project?.place ?? '')
  const [notes, setNotes] = useState(project?.notes ?? '')
  const [target, setTarget] = useState(project?.target ?? '')
  const [remind, setRemind] = useState(project?.remind ?? '')
  const [archiveError, setArchiveError] = useState('')
  const nextKey = useRef(project?.checklist.length ?? 0)
  const [items, setItems] = useState<Item[]>(() => (project?.checklist ?? []).map((item, key) => ({ ...item, key })))
  const update = (key: number, patch: Partial<Item>) =>
    setItems((all) => all.map((item) => (item.key === key ? { ...item, ...patch } : item)))

  function validate() {
    if (!title.trim()) return 'Enter a name.'
    if (date && !isDateKey(date)) return 'Choose a valid date.'
    const dated = items.filter((i) => i.label.trim() && i.date)
    for (let i = 1; i < dated.length; i++)
      if (dated[i]!.date < dated[i - 1]!.date) return `${meta.list} with dates need to be in date order. Move “${dated[i]!.label.trim()}” up or change its date.`
    if (date && dated.some((i) => i.date > date)) return `A ${meta.list.toLowerCase().replace(/s$/, '')} date is after the ${meta.date.toLowerCase()}.`
    return ''
  }

  return (
    <>
      <Stack.Screen options={{ title: `${project ? 'Edit' : 'New'} ${meta.single}` }} />
      <FormSheet
        submit={`Save ${meta.single}`}
        onSubmit={async () => {
          const problem = validate()
          if (problem) return problem
          await save(
            'project',
            {
              kind,
              title: title.trim(),
              date,
              place: goal ? '' : place.trim(),
              notes: notes.trim(),
              target: goal ? target.trim() : '',
              remind: goal ? remind : '',
              archived: project?.archived ?? false,
              checklist: items
                .filter((item) => item.label.trim())
                .map(({ label: text, done, date: when }) => ({ label: text.trim(), done, date: goal ? when : '' })),
            },
            project?.id,
          )
          goBack()
          notify(`${label} saved`)
        }}
        onDelete={
          project &&
          (async () => {
            await remove('project', project.id)
            goBack()
            notify(`${label} deleted`)
          })
        }
        deleteLabel={goal ? 'Delete this goal? Archiving keeps it instead.' : `Delete this ${meta.single} and its checklist?`}
        extra={
          project && goal ? (
            <View style={{ gap: space.s }}>
              <FormError message={archiveError} />
              <Action
                secondary
                icon="archive"
                onPress={() => {
                  const { id, revision: _r, createdAt: _c, updatedAt: _u, ...data } = project
                  save('project', { ...data, archived: !project.archived }, id)
                    .then(() => {
                      goBack()
                      notify(project.archived ? 'Goal restored' : 'Goal archived')
                    })
                    .catch((cause) => setArchiveError(errorText(cause)))
                }}
              >
                {project.archived ? 'Restore goal' : 'Archive goal'}
              </Action>
            </View>
          ) : null
        }
      >
        <Field label={goal ? 'Goal' : 'Name'}>
          <Input value={title} onChangeText={setTitle} placeholder={meta.example} maxLength={100} autoFocus={!project} />
        </Field>
        {goal && (
          <Field label="What does done look like?" optional>
            <Input value={target} onChangeText={setTarget} placeholder="12 books by December" maxLength={120} />
          </Field>
        )}
        <DateField label={meta.date} value={date} onChange={setDate} optional />
        {!goal && (
          <Field label={kind === 'trip' ? 'Destination' : 'Venue'} optional>
            <Input value={place} onChangeText={setPlace} maxLength={120} />
          </Field>
        )}
        <Field label={goal ? 'Why it matters to you' : 'Notes'} optional>
          <Input value={notes} onChangeText={setNotes} maxLength={2500} multiline />
        </Field>
        <View style={{ gap: space.xs }}>
          <FieldLabel label={meta.list} optional />
          {items.map((item, index) => (
            <View key={item.key} style={{ gap: space.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <Checkbox checked={item.done} label={`Mark “${item.label || `item ${index + 1}`}” done`} onPress={() => update(item.key, { done: !item.done })} />
                <Input
                  value={item.label}
                  onChangeText={(text) => update(item.key, { label: text })}
                  accessibilityLabel={`${meta.list} item ${index + 1}`}
                  maxLength={100}
                  style={{ flex: 1 }}
                  autoFocus={!item.label}
                />
                <IconButton icon="x" label={`Remove item ${index + 1}`} onPress={() => setItems((all) => all.filter((e) => e.key !== item.key))} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 44 }}>
                {goal ? (
                  <View style={{ flex: 1 }}>
                    <DateField label="By" value={item.date} onChange={(v) => update(item.key, { date: v })} optional />
                  </View>
                ) : (
                  <View style={{ flex: 1 }} />
                )}
                <MoveButtons label={item.label || `item ${index + 1}`} index={index} count={items.length} onMove={(a, b) => setItems((all) => moveItem(all, a, b))} />
              </View>
            </View>
          ))}
          {items.length < 30 && (
            <View style={{ alignItems: 'flex-start' }}>
              <TextAction icon="plus" onPress={() => setItems((all) => [...all, { key: nextKey.current++, label: '', done: false, date: '' }])}>
                {goal ? 'Add milestone' : 'Add checklist item'}
              </TextAction>
            </View>
          )}
        </View>
        {goal && (
          <>
            <TimeField label="Weekly check-in reminder" value={remind} onChange={setRemind} optional />
            {remind ? <ReminderHint category="tasks" /> : <Small>A gentle reminder every Monday, only if you want one.</Small>}
          </>
        )}
        <PrivacyNote>{`Only you can see this ${meta.single}.`}</PrivacyNote>
      </FormSheet>
    </>
  )
}
