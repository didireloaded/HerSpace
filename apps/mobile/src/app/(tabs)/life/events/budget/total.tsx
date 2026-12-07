import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { BUDGET, budgetFor } from '@/features/event-budget'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies } from '@/model'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// EVENT-08 overall budget for one occasion. It is the figure she types. No budget is suggested.
export default function BudgetTotal() {
  const { occasion } = useLocalSearchParams<{ occasion?: string }>()
  const { items, projects, status, reload, save, remove, notify } = useStore()
  const refId = occasion ?? ''
  const existing = budgetFor(items, refId)
  const title = projects.find((o) => o.id === refId)?.title
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [amount, setAmount] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Budget' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Budget' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = amount.trim() ? parseMoneyInput(amount, currency) : null

  return (
    <>
      <Stack.Screen options={{ title: 'Budget' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!refId) return 'Open this from an occasion’s budget.'
          if (!parsed || parsed.amountMinor < 0) return 'Enter your budget as a number, like 5000.00.'
          const base = existing ? stripMeta(existing) : blankItem(BUDGET, currency)
          await save(
            'item',
            { ...base, collection: BUDGET, refId, name: title ?? base.name, amountMinor: parsed.amountMinor, currency },
            existing?.id,
          )
          goBack()
          notify('Budget saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Budget cleared')
          })
        }
        deleteLabel="Clear this budget?"
      >
        {title ? <Small>{title}</Small> : null}
        <Pair>
          <Field label="Overall budget">
            <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} autoFocus />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <Small>Costs in another currency are listed separately and never added to this budget.</Small>
      </FormSheet>
    </>
  )
}
