import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { randomUUID } from 'expo-crypto'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import {
  categories,
  categoryTones,
  conditions,
  currencies,
  isCategory,
  occasions,
  seasons,
  type Category,
  type Condition,
  type Occasion,
  type Season,
} from '@/model'
import { GarmentArt } from '@/parts'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Choices, Field, FormSheet, Input, MultiChoices, Notice, Pair, Small, SwitchField } from '@/ui'

// W04 Clothing details. Price and condition are optional and never required.
export default function GarmentSheet() {
  const params = useLocalSearchParams<{ id?: string; photo?: string; original?: string; name?: string; category?: string; price?: string; currency?: string }>()
  const { garments, outfits, save, remove, notify } = useStore()
  const item = garments.find((g) => g.id === params.id)
  const [name, setName] = useState(item?.name ?? params.name ?? '')
  const [category, setCategory] = useState<Category>(item?.category ?? (isCategory(params.category) ? params.category : 'Tops'))
  const [color, setColor] = useState(item?.color ?? '')
  const [favorite, setFavorite] = useState(item?.favorite ?? false)
  const [photo, setPhoto] = useState(item?.photo ?? params.photo ?? '')
  const [itemSeasons, setSeasons] = useState<Season[]>(item?.seasons ?? [])
  const [itemOccasions, setOccasions] = useState<Occasion[]>(item?.occasions ?? [])
  const [currency, setCurrency] = useState<CurrencyCode>(item?.currency ?? (currencies.find((c) => c === params.currency) ?? 'NAD'))
  const [price, setPrice] = useState(
    item?.price != null ? (item.price / 100).toFixed(2) : params.price ? (Number(params.price) / 100).toFixed(2) : '',
  )
  const [condition, setCondition] = useState<Condition | ''>(item?.condition ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [care, setCare] = useState(item?.care ?? '')
  const usedIn = item ? outfits.filter((o) => o.items.includes(item.id)) : []
  const duplicate = garments.find(
    (g) => g.id !== item?.id && g.category === category && name.trim() && g.name.trim().toLowerCase() === name.trim().toLowerCase(),
  )
  const preview = { ...(item ?? {}), id: '', revision: 0, createdAt: '', updatedAt: '', name, category, color, favorite, photo, original: '', seasons: [], occasions: [], price: null, currency, condition, status: 'available' as const, lentTo: '', returnBy: '', care, notes }

  return (
    <>
      <Stack.Screen options={{ title: item ? 'Edit clothing' : 'Clothing details' }} />
      <FormSheet
        submit="Save item"
        deleteLabel={
          usedIn.length
            ? `Delete this item? It will be taken out of ${usedIn.length} ${usedIn.length === 1 ? 'outfit' : 'outfits'}. Wear history is kept.`
            : 'Delete this item? Wear history is kept.'
        }
        onSubmit={async () => {
          const label = name.trim()
          if (!label) return 'Enter a name for this item.'
          let amount: number | null = null
          if (price.trim()) {
            const parsed = parseMoneyInput(price, currency)
            if (!parsed || parsed.amountMinor < 0) return 'Enter the price as a number, like 349.99, or leave it empty.'
            amount = parsed.amountMinor
          }
          const id = item?.id ?? randomUUID()
          let stored = item?.photo ?? ''
          if (photo !== stored) stored = photo ? keepFile(photo, id, 'garments') : ''
          const original = item?.original || (params.original ? keepFile(params.original, id, 'originals') : '')
          await save(
            'garment',
            {
              name: label,
              category,
              color: color.trim(),
              favorite,
              photo: stored,
              original,
              seasons: itemSeasons,
              occasions: itemOccasions,
              price: amount,
              currency,
              condition,
              status: item?.status ?? 'available',
              lentTo: item?.lentTo ?? '',
              returnBy: item?.returnBy ?? '',
              care: care.trim(),
              notes: notes.trim(),
            },
            id,
          )
          if (item?.photo && item.photo !== stored) discardPhoto(item.photo)
          goBack()
          notify('Saved to your wardrobe')
        }}
        onDelete={
          item &&
          (async () => {
            for (const o of usedIn) {
              const { id, revision: _r, createdAt: _c, updatedAt: _u, ...data } = o
              await save('outfit', { ...data, items: o.items.filter((i) => i !== item.id), layout: o.layout.filter((l) => l.id !== item.id) }, id)
            }
            await remove('garment', item.id)
            discardPhoto(item.photo)
            discardPhoto(item.original)
            router.dismissTo('/style/wardrobe')
            notify('Item deleted')
          })
        }
      >
        <PhotoField
          label="Photo"
          value={photo}
          onChange={setPhoto}
          tone={categoryTones[category]}
          empty={<GarmentArt item={preview} size={56} />}
        />
        <Field label="Name">
          <Input value={name} onChangeText={setName} placeholder="Cream knit" maxLength={80} autoFocus={!item && !photo} />
        </Field>
        {duplicate ? (
          <Notice title="You may already have this">
            {`“${duplicate.name}” is already in ${duplicate.category}. You can still save this as a separate item.`}
          </Notice>
        ) : null}
        <Choices label="Category" options={categories} value={category} onChange={setCategory} />
        <Field label="Colour" optional>
          <Input value={color} onChangeText={setColor} maxLength={40} placeholder="Cream" />
        </Field>
        <MultiChoices label="Seasons" optional options={seasons} value={itemSeasons} onChange={setSeasons} />
        <MultiChoices label="Occasions" optional options={occasions} value={itemOccasions} onChange={setOccasions} />
        <View style={{ gap: space.s }}>
          <Pair>
            <Field label="Price" optional>
              <Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="0.00" maxLength={12} />
            </Field>
            <View style={{ flex: 1 }}>
              <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
            </View>
          </Pair>
          {price.trim() && parseMoneyInput(price, currency) ? (
            <Small>{formatMoney(parseMoneyInput(price, currency)!)}. Used only for your cost per wear.</Small>
          ) : null}
        </View>
        <Choices label="Condition" optional options={conditions} value={condition} onChange={(c) => setCondition(c === condition ? '' : c)} />
        <SwitchField label="Favourite" value={favorite} onChange={setFavorite} />
        <Field label="Care" optional>
          <Input value={care} onChangeText={setCare} maxLength={200} placeholder="Cold wash, dry flat" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline placeholder="Fit, where it came from" />
        </Field>
      </FormSheet>
    </>
  )
}
