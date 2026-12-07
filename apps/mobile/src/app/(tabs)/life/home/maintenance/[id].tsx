import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { addMonths, dueText, everyText, JOB, LOG, logsFor, scheduleDue } from '@/features/maintenance'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, itemsIn, longDate, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Choices, DateField, ErrorState, Field, FormError, Input, ListGroup, LoadingState, NotFoundState, Row, Screen, Small } from '@/ui'

// HOME-03 One maintenance job: mark it done, see past times. Dates and costs are only what she enters.
export default function MaintenanceJob() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, people, status, reload, save, notify, profile } = useStore()
  const [marking, setMarking] = useState(false)
  const [doneOn, setDoneOn] = useState(todayKey())
  const [cost, setCost] = useState('')
  const [currency, setCurrency] = useState<CurrencyCode>('NAD')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Job' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Job' }} />
        <LoadingState rows={3} />
      </Screen>
    )
  const job = itemsIn(items, JOB).find((i) => i.id === id)
  if (!job)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Job' }} />
        <NotFoundState what="job" onBack={goBack} />
      </Screen>
    )

  const today = todayKey()
  const provider = people.find((x) => x.id === job.personId)
  const logs = logsFor(items, job.id)
  const edit = () => router.push(`/life/home/maintenance/edit?id=${job.id}` as Href)

  async function markDone() {
    if (!job || pending) return
    if (!isDateKey(doneOn)) return setError('Pick the date it was done.')
    const parsed = cost.trim() ? parseMoneyInput(cost, currency) : null
    if (cost.trim() && (!parsed || parsed.amountMinor < 0)) return setError('Enter the cost as a number, like 450.00, or leave it empty.')
    setPending(true)
    setError('')
    try {
      await save(
        'item',
        {
          ...blankItem(LOG, currency),
          name: job.name,
          refId: job.id,
          date: doneOn,
          amountMinor: parsed ? parsed.amountMinor : null,
          currency,
        },
      )
      // An earlier date than the last one is added to the history only.
      if (job.quantity !== null && (!isDateKey(job.date) || doneOn >= job.date)) {
        const until = addMonths(doneOn, job.quantity)
        await save('item', { ...stripMeta(job), date: doneOn, until }, job.id)
        await scheduleDue(job.id, job.name, until, job.fields.remind === 'yes', profile.alerts)
      }
      setMarking(false)
      setCost('')
      setDoneOn(todayKey())
      notify('Marked as done')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Couldn’t save. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: job.name || 'Job' }} />
      <View style={{ gap: space.xs }}>
        <Text style={[type.cardTitle, { color: p.ink }]}>{job.name}</Text>
        <Small>{everyText(job.quantity)}</Small>
        <Small>{dueText(job.until, today)}</Small>
        {isDateKey(job.date) ? <Small>{`Last done ${longDate(job.date)}`}</Small> : null}
        {provider ? <Small>{`Done by ${provider.name}`}</Small> : null}
        {job.notes ? <Small>{job.notes}</Small> : null}
      </View>

      {marking ? (
        <View style={{ gap: space.l }}>
          <DateField label="Date done" value={doneOn} onChange={setDoneOn} />
          <Field label="Cost" optional>
            <Input value={cost} onChangeText={setCost} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          <FormError message={error} />
          <Action pending={pending} onPress={() => void markDone()}>
            Save
          </Action>
          <Action secondary disabled={pending} onPress={() => { setMarking(false); setError('') }}>
            Cancel
          </Action>
        </View>
      ) : (
        <View style={{ gap: space.s }}>
          <Action icon="check" onPress={() => setMarking(true)}>
            Mark done
          </Action>
          <Action secondary icon="edit" onPress={edit}>
            Edit
          </Action>
        </View>
      )}

      <View style={{ gap: space.s }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>History</Text>
        {logs.length ? (
          <ListGroup>
            {logs.map((l) => (
              <Row
                key={l.id}
                icon="check"
                title={isDateKey(l.date) ? longDate(l.date) : 'No date'}
                subtitle={l.amountMinor === null ? 'No cost entered' : formatMoney({ amountMinor: l.amountMinor, currency: l.currency })}
              />
            ))}
          </ListGroup>
        ) : (
          <Small>Nothing recorded yet. Tap Mark done when you do this job.</Small>
        )}
      </View>
    </Screen>
  )
}
