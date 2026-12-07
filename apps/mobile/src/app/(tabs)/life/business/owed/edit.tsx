import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, itemsIn, peopleOf, readDate, todayKey, type Profile } from '@/model'
import { ReminderHint } from '@/reminder-hint'
import { cancelReminder, syncReminder } from '@/reminders'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small, SwitchField } from '@/ui'

// BIZ-13 Money owed editor. A private note and an optional reminder to yourself. Nothing is sent to the customer.
export default function OwedForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, people, status, reload, save, remove, notify, profile } = useStore()
  const existing = itemsIn(items, 'biz-owed').find((i) => i.id === id)
  const customers = peopleOf(people, 'customer')
  const [name, setName] = useState(existing?.name ?? '')
  const [personId, setPersonId] = useState(existing?.personId ?? '')
  const [who, setWho] = useState(existing?.fields.who ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [amount, setAmount] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [asked, setAsked] = useState(existing?.date ?? '')
  const [due, setDue] = useState(existing?.until ?? '')
  const [ref, setRef] = useState(existing?.fields.ref ?? '')
  const [paid, setPaid] = useState(existing?.done ?? false)
  const [paidOn, setPaidOn] = useState(existing?.fields.paidOn ?? '')
  const [remind, setRemind] = useState(existing ? existing.fields.remind === '1' : true)
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit money owed' : 'Add money owed'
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
        <Stack.Screen options={{ title }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const parsed = amount.trim() ? parseMoneyInput(amount, currency) : null

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter what the money is for.'
          if (!parsed || parsed.amountMinor <= 0) return 'Enter the amount as a number, like 450.00.'
          if (asked && !isDateKey(asked)) return 'Pick a valid date for when you asked, or clear it.'
          if (due && !isDateKey(due)) return 'Pick a valid due date or clear it.'
          if (paid && paidOn && !isDateKey(paidOn)) return 'Pick a valid paid date or clear it.'
          const wantsReminder = remind && !paid && isDateKey(due)
          const base = existing ? stripMeta(existing) : blankItem('biz-owed')
          const item = await save(
            'item',
            {
              ...base,
              collection: 'biz-owed',
              name: name.trim(),
              personId,
              date: asked,
              until: due,
              amountMinor: parsed.amountMinor,
              currency,
              done: paid,
              notes: notes.trim(),
              fields: {
                ...base.fields,
                who: personId ? '' : who.trim(),
                ref: ref.trim(),
                paidOn: paid ? paidOn || todayKey() : '',
                remind: remind ? '1' : '0',
              },
            },
            existing?.id,
          )
          const scheduled = wantsReminder ? await schedule(item.id, due, profile.alerts) : (await cancelReminder(item.id), false)
          goBack()
          notify(wantsReminder ? (scheduled ? 'Saved with a reminder' : 'Saved without a reminder') : 'Saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await cancelReminder(existing.id)
            await remove('item', existing.id)
            goBack()
            notify('Removed')
          })
        }
        deleteLabel="Remove this entry?"
      >
        <Small>This is a note for you. Nothing is sent to the customer.</Small>
        <Field label="What it is for">
          <Input value={name} onChangeText={setName} maxLength={100} autoFocus={!existing} placeholder="Logo design, final payment" />
        </Field>

        {customers.length ? (
          <Field label="Who owes it" optional>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {customers.map((c) => (
                <Chip key={c.id} label={c.name || 'Unnamed'} selected={personId === c.id} onPress={() => setPersonId(personId === c.id ? '' : c.id)} />
              ))}
            </View>
          </Field>
        ) : null}
        {!personId ? (
          <Field label={customers.length ? 'Or type a name' : 'Who owes it'} optional>
            <Input value={who} onChangeText={setWho} maxLength={80} />
          </Field>
        ) : null}

        <Pair>
          <Field label="Amount">
            <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed && parsed.amountMinor > 0 ? <Small>{formatMoney(parsed)}</Small> : null}

        <DateField label="Date you asked for payment" value={asked} onChange={setAsked} optional />
        <DateField label="Due date" value={due} onChange={setDue} optional />
        <Field label="Your reference" optional>
          <Input value={ref} onChangeText={setRef} maxLength={60} autoCapitalize="characters" autoCorrect={false} />
        </Field>

        <SwitchField label="Paid" value={paid} onChange={(v) => { setPaid(v); if (v && !paidOn) setPaidOn(todayKey()) }} />
        {paid ? <DateField label="Date paid" value={paidOn} onChange={setPaidOn} optional /> : null}

        {!paid ? (
          <>
            <SwitchField label="Remind me on the due date" value={remind} onChange={setRemind} detail="9:00 on this phone. The notification says only that a payment is due." />
            {remind && !isDateKey(due) ? <Small>Add a due date to get a reminder.</Small> : null}
            <ReminderHint category="tasks" />
          </>
        ) : null}

        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}

// One local notification at 09:00 on the due date. It carries no name or amount. Returns false if it could not be scheduled.
async function schedule(id: string, due: string, alerts: Profile['alerts']) {
  const when = readDate(due)
  when.setHours(9, 0, 0, 0)
  return syncReminder(id, { title: 'Payment reminder', body: 'A payment is due today', when: { at: when }, category: 'tasks' }, alerts).catch(() => false)
}
