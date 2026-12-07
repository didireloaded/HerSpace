import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { confirmOwner, lockSupport } from '@/lock'
import { blankItem, currencies, isDateKey, itemsIn } from '@/model'
import { useStore } from '@/store'
import { Action, Choices, DateField, ErrorState, Field, FormError, FormSheet, Input, LoadingState, Pair, PrivacyNote, Screen, Small } from '@/ui'

// CAREER-05 Salary entry editor. Amounts are only what she types. Existing entries open after the phone's owner check.
// It does not compare, estimate or advise, and shares nothing with other screens.
const units = ['month', 'year', 'hour'] as const
const unitLabels = { month: 'Per month', year: 'Per year', hour: 'Per hour' }
const bases = ['gross', 'net'] as const
const basisLabels = { gross: 'Before tax', net: 'After tax' }

export default function SalaryEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'salary').find((i) => i.id === id)
  const [open, setOpen] = useState(!id)
  const [checking, setChecking] = useState(!!id)
  const [gateError, setGateError] = useState('')
  const [role, setRole] = useState(existing?.name ?? '')
  const [employer, setEmployer] = useState(existing?.fields.employer ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [amount, setAmount] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [unit, setUnit] = useState<(typeof units)[number]>(
    units.find((u) => u === existing?.unit) ?? 'month',
  )
  const [basis, setBasis] = useState<(typeof bases)[number] | ''>(bases.find((b) => b === existing?.fields.basis) ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  useEffect(() => {
    if (!id) return
    let live = true
    void lockSupport()
      .then((s) => {
        if (!live) return
        if (s !== 'ready') setOpen(true)
        setChecking(false)
      })
      .catch(() => live && setChecking(false))
    return () => {
      live = false
    }
  }, [id])

  async function unlock() {
    setGateError('')
    try {
      if (await confirmOwner('Show salary history')) setOpen(true)
      else setGateError('Not confirmed, so the amount stays hidden.')
    } catch {
      setGateError('Couldn’t check your Face ID, Touch ID or passcode. Try again.')
    }
  }

  const title = existing ? 'Edit entry' : 'New entry'
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading' || checking)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Salary entry' }} />
        <LoadingState rows={2} />
      </Screen>
    )
  if (!open)
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <PrivacyNote>Your salary amounts stay hidden until your phone confirms it is you.</PrivacyNote>
        <FormError message={gateError} />
        <Action icon="lock" onPress={() => void unlock()}>
          Show salary history
        </Action>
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
          if (!role.trim()) return 'Enter the role.'
          if (!amount.trim() || !parsed || parsed.amountMinor < 0) return 'Enter the amount as a number, like 25000.00.'
          if (!date || !isDateKey(date)) return 'Pick the start date.'
          if (until && !isDateKey(until)) return 'Pick a valid end date or clear it.'
          if (until && until < date) return 'The end date is before the start date.'
          const base = existing ? stripMeta(existing) : blankItem('salary', currency)
          await save(
            'item',
            {
              ...base,
              name: role.trim(),
              amountMinor: parsed.amountMinor,
              currency,
              unit,
              date,
              until,
              notes: notes.trim(),
              fields: { ...base.fields, employer: employer.trim(), basis },
            },
            existing?.id,
          )
          goBack()
          notify('Entry saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Entry removed')
          })
        }
        deleteLabel="Remove this entry?"
      >
        <Field label="Role">
          <Input value={role} onChangeText={setRole} maxLength={80} autoFocus={!existing} />
        </Field>
        <Field label="Employer" optional>
          <Input value={employer} onChangeText={setEmployer} maxLength={80} />
        </Field>
        <Pair>
          <Field label="Amount">
            <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <Choices label="Period" options={units} labels={unitLabels} value={unit} onChange={setUnit} />
        <Choices
          label="Before or after tax"
          optional
          options={bases}
          labels={basisLabels}
          value={basis}
          onChange={(b) => setBasis(b === basis ? '' : b)}
        />
        <DateField label="Start date" value={date} onChange={setDate} />
        <DateField label="End date" value={until} onChange={setUntil} optional />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        <PrivacyNote>Stored on this phone only. Only the amounts you type are kept.</PrivacyNote>
      </FormSheet>
    </>
  )
}
