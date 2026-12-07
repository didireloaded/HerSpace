import { parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { currencies, isPurchaseScope, purchaseScopeLabels, type PurchaseScope, type ShoppingBudget } from '@/model'
import { useStore } from '@/store'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Segmented, Small } from '@/ui'

// Monthly budget (SHOP-05). One limit per scope. Spending is totalled from purchases entered by hand.
export default function BudgetSheet() {
  const { scope: scopeParam } = useLocalSearchParams<{ scope?: string }>()
  const { shoppingBudgets, status, reload } = useStore()
  const [scope, setScope] = useState<PurchaseScope>(isPurchaseScope(scopeParam) ? scopeParam : 'personal')

  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Monthly budget' }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Monthly budget' }} />
        <ErrorState message="Your budgets couldn’t be loaded." onRetry={reload} />
      </Screen>
    )

  // Keyed by scope so switching scope loads that scope's saved limit into the form.
  return (
    <>
      <Stack.Screen options={{ title: 'Monthly budget' }} />
      <BudgetEditor key={scope} scope={scope} onScope={setScope} existing={shoppingBudgets.find((b) => b.scope === scope)} />
    </>
  )
}

function BudgetEditor({
  scope,
  onScope,
  existing,
}: {
  scope: PurchaseScope
  onScope: (next: PurchaseScope) => void
  existing: ShoppingBudget | undefined
}) {
  const { save, remove, notify } = useStore()
  const [amount, setAmount] = useState(existing ? minorText(existing.limitMinor) : '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')

  return (
    <FormSheet
      submit="Save budget"
      onSubmit={async () => {
        const parsed = parseMoneyInput(amount, currency)
        if (!parsed || parsed.amountMinor <= 0) return 'Enter a monthly limit above zero, like 5000.00.'
        await save('shoppingBudget', { scope, currency, limitMinor: parsed.amountMinor }, existing?.id)
        goBack()
        notify('Budget saved')
      }}
      onDelete={
        existing &&
        (async () => {
          await remove('shoppingBudget', existing.id)
          goBack()
          notify('Budget removed')
        })
      }
      deleteLabel="Remove this budget?"
    >
      <Segmented
        label="Scope"
        options={[
          { value: 'personal', label: purchaseScopeLabels.personal },
          { value: 'business', label: purchaseScopeLabels.business },
        ]}
        value={scope}
        onChange={onScope}
      />
      <Pair>
        <Field label="Monthly limit">
          <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} autoFocus={!existing} />
        </Field>
        <View style={{ flex: 1 }}>
          <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
        </View>
      </Pair>
      <Small>Only purchases you enter count toward this limit. Nothing is read from a bank or card.</Small>
    </FormSheet>
  )
}

// Minor units to an input string without floating point, e.g. 500000 becomes "5000.00".
function minorText(minor: number) {
  const digits = String(Math.abs(minor)).padStart(3, '0')
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`
}
