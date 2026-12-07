import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { currencies, isPurchaseScope, purchaseScopeLabels, todayKey, type PurchaseScope } from '@/model'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// Purchase editor. Every field is typed in by the user. The return and warranty dates are the
// user's own record of what the store said, so the app never guesses them.
export default function PurchaseSheet() {
  const { id, scope: scopeParam } = useLocalSearchParams<{ id?: string; scope?: string }>()
  const { purchases, save, remove, notify, status, reload } = useStore()
  const existing = purchases.find((x) => x.id === id)
  const [item, setItem] = useState(existing?.item ?? '')
  const [merchant, setMerchant] = useState(existing?.merchant ?? '')
  const [date, setDate] = useState(existing?.date ?? todayKey())
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [amount, setAmount] = useState(existing ? minorText(existing.amountMinor) : '')
  const [scope, setScope] = useState<PurchaseScope>(existing?.scope ?? (isPurchaseScope(scopeParam) ? scopeParam : 'personal'))
  const [returnBy, setReturnBy] = useState(existing?.returnBy ?? '')
  const [warrantyUntil, setWarrantyUntil] = useState(existing?.warrantyUntil ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const parsed = amount.trim() ? parseMoneyInput(amount, currency) : null

  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Purchase' }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Purchase' }} />
        <ErrorState message="Your purchases couldn’t be loaded." onRetry={reload} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit purchase' : 'Add purchase' }} />
      <FormSheet
        submit="Save"
        onSubmit={async () => {
          if (!item.trim()) return 'Enter what you bought.'
          if (!parsed || parsed.amountMinor <= 0) return 'Enter the amount as a number, like 499.00.'
          if (returnBy && returnBy < date) return 'The return-by date is before the purchase date.'
          if (warrantyUntil && warrantyUntil < date) return 'The warranty end is before the purchase date.'
          await save(
            'purchase',
            {
              item: item.trim(),
              merchant: merchant.trim(),
              date,
              amountMinor: parsed.amountMinor,
              currency,
              scope,
              source: existing?.source ?? 'manual',
              returnBy,
              warrantyUntil,
              notes: notes.trim(),
            },
            existing?.id,
          )
          goBack()
          notify('Purchase saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('purchase', existing.id)
            goBack()
            notify('Purchase removed')
          })
        }
      >
        <Field label="Item">
          <Input value={item} onChangeText={setItem} maxLength={120} autoFocus={!existing} placeholder="Linen shirt" />
        </Field>
        <Field label="Shop" optional>
          <Input value={merchant} onChangeText={setMerchant} maxLength={120} placeholder="Shop name" />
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
        <DateField label="Purchase date" value={date} onChange={setDate} />
        <Choices
          label="Scope"
          options={['personal', 'business'] as const}
          labels={purchaseScopeLabels}
          value={scope}
          onChange={setScope}
        />
        <DateField label="Return by" optional value={returnBy} onChange={setReturnBy} />
        <DateField label="Warranty until" optional value={warrantyUntil} onChange={setWarrantyUntil} />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}

// Minor units to an input string without floating point, e.g. 1250 becomes "12.50".
function minorText(minor: number) {
  const digits = String(Math.abs(minor)).padStart(3, '0')
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`
}
