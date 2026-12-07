import { randomUUID } from 'expo-crypto'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { addDays, isDateKey, todayKey } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { DateField, Field, FormSheet, Input, Pair, Small, TextAction } from '@/ui'

// B05 Add product. Manual entry only; barcode lookup isn’t connected.
export default function ProductSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { products, routines, save, remove, notify } = useStore()
  const product = products.find((p) => p.id === id)
  const [name, setName] = useState(product?.name ?? '')
  const [brand, setBrand] = useState(product?.brand ?? '')
  const [kind, setKind] = useState(product?.kind ?? '')
  const [opened, setOpened] = useState(product?.opened ?? '')
  const [shade, setShade] = useState(product?.shade ?? '')
  const [finish, setFinish] = useState(product?.finish ?? '')
  const [expires, setExpires] = useState(product?.expires ?? '')
  const [months, setMonths] = useState('')
  const [notes, setNotes] = useState(product?.notes ?? '')
  const [photo, setPhoto] = useState(product?.photo ?? '')
  const linked = product ? routines.filter((r) => r.steps.some((s) => s.productId === product.id)) : []
  return (
    <>
      <Stack.Screen options={{ title: product ? 'Edit product' : 'Add product' }} />
      <FormSheet
        submit="Save product"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the product name.'
          if (opened && !isDateKey(opened)) return 'Choose a valid opened date.'
          if (expires && !isDateKey(expires)) return 'Choose a valid use-by date.'
          if (opened && expires && expires < opened) return 'The use-by date is before the opened date.'
          const recordId = product?.id ?? randomUUID()
          let stored = product?.photo ?? ''
          if (photo !== stored) stored = photo ? keepFile(photo, recordId, 'beauty') : ''
          await save(
            'product',
            { name: name.trim(), brand: brand.trim(), kind: kind.trim(), shade: shade.trim(), finish: finish.trim(), opened, expires, notes: notes.trim(), photo: stored, status: product?.status ?? 'active' },
            recordId,
          )
          if (product?.photo && product.photo !== stored) discardPhoto(product.photo)
          goBack()
          notify('Product saved')
        }}
        onDelete={
          product &&
          (async () => {
            if (linked.length) return `Take it out of ${linked.map((r) => r.name).join(', ')} first, or archive it instead.`
            await remove('product', product.id)
            discardPhoto(product.photo)
            router.dismissTo('/style/beauty/products')
            notify('Product deleted')
          })
        }
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!product} placeholder="Gentle cleanser" />
        </Field>
        <Pair>
          <Field label="Brand" optional>
            <Input value={brand} onChangeText={setBrand} maxLength={60} />
          </Field>
          <Field label="Type" optional>
            <Input value={kind} onChangeText={setKind} maxLength={40} placeholder="Cleanser" />
          </Field>
        </Pair>
        <Pair>
          <Field label="Shade or scent" optional>
            <Input value={shade} onChangeText={setShade} maxLength={60} placeholder="Warm beige 3" />
          </Field>
          <Field label="Finish" optional>
            <Input value={finish} onChangeText={setFinish} maxLength={40} placeholder="Matte" />
          </Field>
        </Pair>
        <DateField label="Opened on" value={opened} onChange={setOpened} optional />
        <DateField label="Use by" value={expires} onChange={setExpires} optional />
        {opened ? (
          <Pair>
            <Field label="Or months after opening" optional>
              <Input value={months} onChangeText={setMonths} keyboardType="number-pad" maxLength={2} placeholder="12" />
            </Field>
            <TextAction
              icon="check"
              onPress={() => {
                const n = Number(months)
                if (Number.isInteger(n) && n > 0 && n <= 60) setExpires(addDays(opened || todayKey(), Math.round(n * 30.44)))
              }}
            >
              Work it out
            </TextAction>
          </Pair>
        ) : null}
        <Small>Check the jar symbol (like 12M) for months after opening. These dates are yours; Her Space doesn’t verify them.</Small>
        <PhotoField label="Photo" value={photo} onChange={setPhoto} />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
