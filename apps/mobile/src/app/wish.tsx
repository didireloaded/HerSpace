import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { categories, currencies, isHttpsUrl, wishPriorities, type Category, type WishPriority } from '@/model'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Choices, Field, FormError, FormSheet, Input, Pair, Small } from '@/ui'

const priorityLabels = { low: 'Low', medium: 'Medium', high: 'High' }

// W14 Wishlist editor
export default function WishSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { wishes, save, remove, notify } = useStore()
  const wish = wishes.find((w) => w.id === id)
  const [name, setName] = useState(wish?.name ?? '')
  const [url, setUrl] = useState(wish?.url ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(wish?.currency ?? 'NAD')
  const [price, setPrice] = useState(wish?.price != null ? (wish.price / 100).toFixed(2) : '')
  const [priority, setPriority] = useState<WishPriority>(wish?.priority ?? 'medium')
  const [category, setCategory] = useState<Category | ''>(wish?.category ?? '')
  const [notes, setNotes] = useState(wish?.notes ?? '')
  const [actionError, setActionError] = useState('')
  return (
    <>
      <Stack.Screen options={{ title: wish ? 'Edit wishlist item' : 'Wishlist item' }} />
      <FormSheet
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          const link = url.trim()
          if (link && !isHttpsUrl(link)) return 'Links need to start with https:// so they open safely.'
          let amount: number | null = null
          if (price.trim()) {
            const parsed = parseMoneyInput(price, currency)
            if (!parsed || parsed.amountMinor < 0) return 'Enter the price as a number, like 499.00, or leave it empty.'
            amount = parsed.amountMinor
          }
          await save('wish', { name: name.trim(), url: link, price: amount, currency, priority, category, notes: notes.trim(), bought: wish?.bought ?? false }, wish?.id)
          goBack()
          notify('Wishlist saved')
        }}
        onDelete={
          wish &&
          (async () => {
            await remove('wish', wish.id)
            goBack()
            notify('Removed from wishlist')
          })
        }
        extra={
          wish ? (
            <View style={{ gap: space.s }}>
              <FormError message={actionError} />
              {wish.url ? (
                <Action secondary icon="link" onPress={() => void Linking.openURL(wish.url).catch(() => setActionError('Couldn’t open that link.'))}>
                  Open link
                </Action>
              ) : null}
              <Action
                secondary
                icon="check"
                onPress={() =>
                  void save('wish', { ...stripMeta(wish), bought: !wish.bought }, wish.id)
                    .then(() => {
                      goBack()
                      notify(wish.bought ? 'Moved back to wanted' : 'Marked as bought')
                    })
                    .catch((cause) => setActionError(errorText(cause)))
                }
              >
                {wish.bought ? 'Mark as not bought' : 'Mark as bought'}
              </Action>
              {wish.bought && (
                <Action
                  secondary
                  icon="shirt"
                  onPress={() =>
                    router.replace({
                      pathname: '/garment',
                      params: { name: wish.name, category: wish.category || 'Tops', price: wish.price != null ? String(wish.price) : '', currency: wish.currency },
                    })
                  }
                >
                  Add to wardrobe
                </Action>
              )}
            </View>
          ) : null
        }
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!wish} placeholder="Linen shirt" />
        </Field>
        <Field label="Link" optional>
          <Input value={url} onChangeText={setUrl} maxLength={500} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <Pair>
          <Field label="Price" optional>
            <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={12} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {price.trim() && parseMoneyInput(price, currency) ? <Small>{formatMoney(parseMoneyInput(price, currency)!)}</Small> : null}
        <Choices label="Priority" options={wishPriorities} labels={priorityLabels} value={priority} onChange={setPriority} />
        <Choices label="Category" optional options={categories} value={category} onChange={(c) => setCategory(c === category ? '' : c)} />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
