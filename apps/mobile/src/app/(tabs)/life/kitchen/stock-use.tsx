import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { amountText, quantityAfterUse, type StockItem } from '@/model'
import { useStore } from '@/store'
import { ErrorState, Field, FormSheet, Input, LoadingState, Notice, NotFoundState, Screen, Small } from '@/ui'

// Takes an amount out of stock. The stock only goes down after you confirm.
export default function StockUse() {
  const params = useLocalSearchParams<{ id?: string }>()
  const { stockItems, status, reload } = useStore()
  if (status.state === 'loading') return <Screen><LoadingState rows={2} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>
  const item = stockItems.find((s) => s.id === params.id)
  if (!item)
    return (
      <Screen>
        <NotFoundState what="item" onBack={goBack} />
      </Screen>
    )
  return <UseForm item={item} />
}

function UseForm({ item }: { item: StockItem }) {
  const { save, notify } = useStore()
  const [amount, setAmount] = useState('')
  const now = amountText(item.quantity, item.unit)
  const unitLabel = item.unit ? ` (${item.unit})` : ''

  return (
    <>
      <Stack.Screen options={{ title: `Use some of ${item.name}` }} />
      <FormSheet
        submit="Confirm amount used"
        onSubmit={async () => {
          if (item.quantity === null) return 'Add an amount to this item first.'
          const used = Number(amount.trim().replace(',', '.'))
          if (!amount.trim() || !Number.isFinite(used) || used <= 0) return 'Enter the amount you used, above 0.'
          if (used > item.quantity) return `You only have ${now}. Enter up to that amount.`
          await save('stockItem', { ...stripMeta(item), quantity: quantityAfterUse(item.quantity, used) }, item.id)
          goBack()
          notify(`${item.name} updated`)
        }}
      >
        <Notice title={now ? `You have ${now}` : 'No amount entered'}>
          {now ? 'Nothing changes until you confirm the amount.' : 'Add an amount to this item before you use some.'}
        </Notice>
        {item.quantity !== null ? (
          <Field label={`Amount used${unitLabel}`}>
            <Input value={amount} onChangeText={setAmount} placeholder="1" keyboardType="decimal-pad" maxLength={8} autoFocus style={{ width: 160 }} />
          </Field>
        ) : null}
        <Small>If this uses it all, the item stays listed at zero until you remove it.</Small>
      </FormSheet>
    </>
  )
}
