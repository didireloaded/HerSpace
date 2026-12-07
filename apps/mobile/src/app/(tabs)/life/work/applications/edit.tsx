import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, isDateKey, itemsIn, todayKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, NotFoundState, Screen, Small } from '@/ui'

// CAREER-03 application editor. Saves what she types and appends to the status history on a change. No salary, no submission, no site lookups.
const statuses = ['saved', 'applied', 'interview', 'offered', 'closed'] as const
type AppStatus = (typeof statuses)[number]
const statusLabels: Record<AppStatus, string> = { saved: 'Saved', applied: 'Applied', interview: 'Interview', offered: 'Offered', closed: 'Closed' }
const outcomes = ['Not selected', 'Withdrew', 'Declined offer', 'Accepted'] as const
type Outcome = (typeof outcomes)[number]

type Step = { status: string; on: string }
function readHistory(text: string | undefined): Step[] {
  try {
    const list = JSON.parse(text ?? '[]')
    return Array.isArray(list)
      ? list.filter((s): s is Step => typeof s?.status === 'string' && typeof s?.on === 'string')
      : []
  } catch {
    return []
  }
}

export default function ApplicationEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = id ? itemsIn(items, 'application').find((i) => i.id === id) : undefined
  const [name, setName] = useState(existing?.name ?? '')
  const [company, setCompany] = useState(existing?.fields.company ?? '')
  const [source, setSource] = useState(existing?.fields.source ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [state, setState] = useState<AppStatus>((statuses as readonly string[]).includes(existing?.status ?? '') ? (existing!.status as AppStatus) : 'saved')
  const [outcome, setOutcome] = useState<Outcome | ''>((outcomes as readonly string[]).includes(existing?.fields.outcome ?? '') ? (existing!.fields.outcome as Outcome) : '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit application' : 'New application'
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Application' }} />
        <LoadingState rows={2} />
      </Screen>
    )
  if (id && !existing)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Application' }} />
        <NotFoundState what="application" onBack={goBack} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the role.'
          if (link.trim() && !/^https:\/\/\S+$/i.test(link.trim())) return 'The link must start with https:// or be left empty.'
          if (until && !isDateKey(until)) return 'Pick a valid closing date or clear it.'
          if (date && !isDateKey(date)) return 'Pick a valid date applied or clear it.'
          if (state === 'closed' && !outcome) return 'Choose how it ended.'

          const history = readHistory(existing?.fields.history)
          const last = history[history.length - 1]
          if (!last || last.status !== state) history.push({ status: state, on: todayKey() })

          const base = existing ? stripMeta(existing) : blankItem('application')
          await save(
            'item',
            {
              ...base,
              name: name.trim(),
              status: state,
              link: link.trim(),
              until,
              date,
              notes: notes.trim(),
              fields: {
                ...base.fields,
                company: company.trim(),
                source: source.trim(),
                outcome: state === 'closed' ? outcome : '',
                history: JSON.stringify(history),
              },
            },
            existing?.id,
          )
          goBack()
          notify('Application saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            router.dismissTo('/life/work/applications' as Href)
            notify('Application removed')
          })
        }
        deleteLabel="Remove this application?"
      >
        <Field label="Role">
          <Input value={name} onChangeText={setName} maxLength={100} autoFocus={!existing} />
        </Field>
        <Field label="Company" optional>
          <Input value={company} onChangeText={setCompany} maxLength={100} />
        </Field>
        <Field label="Where you found it" optional>
          <Input value={source} onChangeText={setSource} maxLength={100} />
        </Field>
        <Field label="Link" optional>
          <Input value={link} onChangeText={setLink} maxLength={300} keyboardType="url" autoCapitalize="none" autoCorrect={false} placeholder="https://" />
        </Field>
        <Small>The link is only saved so you can open it later. Nothing is fetched from it.</Small>
        <DateField label="Closing date" value={until} onChange={setUntil} optional />
        <DateField label="Date applied" value={date} onChange={setDate} optional />
        <Choices label="Status" options={statuses} labels={statusLabels} value={state} onChange={setState} />
        {state === 'closed' ? (
          <Choices label="How it ended" options={outcomes} value={outcome} onChange={setOutcome} />
        ) : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
