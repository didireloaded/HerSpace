import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, todayKey } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// HOME-09 meter reading editor. Stores what she types: no estimates, forecasts or tariffs.
const utilities = ['electricity', 'water', 'gas', 'other'] as const
type Utility = (typeof utilities)[number]
const utilityLabels: Record<Utility, string> = { electricity: 'Electricity', water: 'Water', gas: 'Gas', other: 'Other' }
const unitChips = ['kWh', 'kL', 'm³', 'units'] as const
const isUtility = (v: unknown): v is Utility => utilities.some((u) => u === v)

export default function MeterEdit() {
  const { id, utility: utilityParam } = useLocalSearchParams<{ id?: string; utility?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === 'reading')
  const [utility, setUtility] = useState<Utility>(
    isUtility(existing?.status) ? existing.status : isUtility(utilityParam) ? utilityParam : 'electricity',
  )
  const [date, setDate] = useState(existing?.date ?? todayKey())
  const [reading, setReading] = useState(existing?.quantity != null ? String(existing.quantity) : '')
  const [unit, setUnit] = useState(existing?.unit ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [paid, setPaid] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit reading' : 'New reading' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Reading' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = paid.trim() ? parseMoneyInput(paid, currency) : null
  const unitChip = unitChips.find((u) => u === unit) ?? ''

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit reading' : 'New reading' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!isDateKey(date)) return 'Pick the date of the reading.'
          const text = reading.trim().replace(',', '.')
          if (!text) return 'Enter the meter reading.'
          if (!/^\d+(\.\d{1,3})?$/.test(text)) return 'Enter the reading as a number that is not negative, with up to three decimals.'
          if (paid.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the amount paid as a number, like 450.00, or leave it empty.'
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem('reading')),
              status: utility,
              name: `${utilityLabels[utility]} reading`,
              date,
              quantity: Number(text),
              unit: unit.trim(),
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              notes: notes.trim(),
            },
            existing?.id,
          )
          goBack()
          notify('Reading saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Reading removed')
          })
        }
        deleteLabel="Remove this reading?"
      >
        <Choices label="Utility" options={utilities} labels={utilityLabels} value={utility} onChange={setUtility} />
        <DateField label="Reading date" value={date} onChange={setDate} />
        <Field label="Meter reading">
          <Input
            value={reading}
            onChangeText={setReading}
            keyboardType="decimal-pad"
            maxLength={14}
            placeholder="12345.6"
            accessibilityLabel="Meter reading"
          />
        </Field>
        <Choices
          label="Unit"
          optional
          options={unitChips}
          value={unitChip}
          onChange={(u) => setUnit(u === unit ? '' : u)}
        />
        <Field label="Or type another unit" optional>
          <Input value={unit} onChangeText={setUnit} maxLength={20} autoCapitalize="none" placeholder="Litres" />
        </Field>
        <Small>Differences are only shown between readings that use the same unit.</Small>
        <Pair>
          <Field label="Amount paid" optional>
            <Input value={paid} onChangeText={setPaid} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
