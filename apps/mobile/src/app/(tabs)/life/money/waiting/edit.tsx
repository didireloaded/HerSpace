import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { addDays, blankItem, currencies, isDateKey, itemsIn, longDate, readDate, todayKey, type Profile } from '@/model'
import { ReminderHint } from '@/reminder-hint'
import { cancelReminder, syncReminder } from '@/reminders'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small, SwitchField } from '@/ui'

// SHOP-12 waiting list item. Wait length sets the end date from the day it is created. No prices are looked up and nothing is judged or counted.
const waits = ['1 day', '3 days', '7 days', '14 days', '30 days'] as const
type Wait = (typeof waits)[number]
const waitDays: Record<Wait, number> = { '1 day': 1, '3 days': 3, '7 days': 7, '14 days': 14, '30 days': 30 }
const decisions = ['Still waiting', 'Bought', 'Let go'] as const
type Decision = (typeof decisions)[number]
const decisionOf: Record<Decision, string> = { 'Still waiting': '', Bought: 'bought', 'Let go': 'let-go' }
const labelOf = (s: string): Decision => (s === 'bought' ? 'Bought' : s === 'let-go' ? 'Let go' : 'Still waiting')

export default function WaitingForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify, profile } = useStore()
  const existing = itemsIn(items, 'waiting').find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [price, setPrice] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [wait, setWait] = useState<Wait | ''>((waits.find((w) => w === existing?.fields.wait) ?? (existing ? '' : '7 days')) as Wait | '')
  const [remind, setRemind] = useState(existing ? existing.fields.remind === '1' : true)
  const [decision, setDecision] = useState<Decision>(labelOf(existing?.status ?? ''))
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit item' : 'New item'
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
        <Stack.Screen options={{ title: 'Item' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = price.trim() ? parseMoneyInput(price, currency) : null
  const today = todayKey()
  const changedWait = !existing || wait !== (existing.fields.wait ?? '')
  const until = wait && changedWait ? addDays(today, waitDays[wait]) : (existing?.until ?? '')

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter what it is.'
          if (price.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the price as a number, like 250.00, or leave it empty.'
          const url = link.trim()
          if (url && !isHttps(url)) return 'The link needs to start with https://, or leave it empty.'
          if (!isDateKey(until)) return 'Choose how long to wait.'
          const status = decisionOf[decision]
          const saved = await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem('waiting')),
              name: name.trim(),
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              link: url,
              until,
              status,
              notes: notes.trim(),
              fields: { ...existing?.fields, wait: wait || (existing?.fields.wait ?? ''), remind: remind ? '1' : '0' },
            },
            existing?.id,
          )
          const scheduled = status === '' && remind ? await scheduleEnd(saved.id, name.trim(), until, profile.alerts) : (await cancelReminder(saved.id).catch(() => undefined), false)
          goBack()
          notify(status === '' && remind ? (scheduled ? 'Saved with a reminder' : 'Saved without a reminder') : 'Saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await cancelReminder(existing.id).catch(() => undefined)
            await remove('item', existing.id)
            goBack()
            notify('Item removed')
          })
        }
        deleteLabel="Remove this item?"
      >
        <Small>Add what you are thinking of buying. Don’t enter card numbers or passwords.</Small>
        <Field label="What is it">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Leather bag" />
        </Field>
        <Pair>
          <Field label="Price" optional>
            <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <Field label="Link" optional>
          <Input
            value={link}
            onChangeText={setLink}
            maxLength={300}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://"
          />
        </Field>
        <Choices
          label={existing ? 'Wait length (a new choice counts from today)' : 'Wait length'}
          options={waits}
          value={wait}
          onChange={setWait}
        />
        {isDateKey(until) ? <Small>{`The wait ends on ${longDate(until)}`}</Small> : null}
        <SwitchField label="Remind me" value={remind} onChange={setRemind} detail="A notification at 09:00 when the wait ends" />
        <ReminderHint category="tasks" />
        {existing ? <Choices label="Decision" options={decisions} value={decision} onChange={setDecision} /> : null}
        <Field label="Why you want it" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}

function isHttps(value: string) {
  if (!/^https:\/\/[^\s/]+/i.test(value)) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

// One local notification at 09:00 on the day the wait ends. Returns false when none is scheduled.
async function scheduleEnd(id: string, name: string, until: string, alerts: Profile['alerts']) {
  const when = readDate(until)
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    { title: 'Waiting list', body: `Your wait is over for ${name}`, when: { at: when }, category: 'tasks' },
    alerts,
  ).catch(() => false)
}
