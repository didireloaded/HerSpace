import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { goBack, stripMeta } from '@/hooks'
import { priceCollection, productCollection } from '@/features/price-compare'
import { blankItem, itemsIn } from '@/model'
import { useStore } from '@/store'
import { ErrorState, Field, FormSheet, Input, LoadingState, Screen } from '@/ui'

// SHOP-03 product editor. Deleting a product also deletes the prices you typed for it. Nothing is looked up.
export default function ProductForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, productCollection).find((i) => i.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit product' : 'New product' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Product' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit product' : 'New product' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the product name.'
          await save(
            'item',
            { ...blankItem(productCollection), ...(existing ? stripMeta(existing) : {}), name: name.trim(), notes: notes.trim() },
            existing?.id,
          )
          goBack()
          notify('Product saved')
        }}
        onDelete={
          existing &&
          (async () => {
            for (const price of itemsIn(items, priceCollection).filter((i) => i.refId === existing.id)) await remove('item', price.id)
            await remove('item', existing.id)
            router.dismissTo('/life/money/prices' as Href)
            notify('Product and its prices removed')
          })
        }
        deleteLabel="Remove this product and the prices you entered for it?"
      >
        <Field label="Product">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Kettle, 1.7 L" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
