import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { goBack } from '@/hooks'
import { blankItem, categories, type Category } from '@/model'
import { GarmentGrid, GarmentTile } from '@/parts'
import { useStore } from '@/store'
import { gutter, space } from '@/theme'
import { Chip, EmptyLine, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small } from '@/ui'
import { CAPSULE, capsuleIds, pieces } from './index'

// STYLE-02 Capsule editor. She names the capsule and taps each piece in or out. It never suggests pieces.
export default function CapsuleEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { status, reload, items, garments, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === CAPSULE)
  const [name, setName] = useState(existing?.name ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [picked, setPicked] = useState<string[] | null>(null)
  const [category, setCategory] = useState<Category | ''>('')

  const title = existing ? 'Edit capsule' : 'New capsule'
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Capsule' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const live = new Set(garments.map((g) => g.id))
  const chosen = picked ?? (existing ? capsuleIds(existing).filter((g) => live.has(g)) : [])
  const shown = garments.filter((g) => !category || g.category === category)
  const toggle = (gid: string) => setPicked(chosen.includes(gid) ? chosen.filter((x) => x !== gid) : [...chosen, gid])

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          await save(
            'item',
            {
              ...(existing ?? blankItem(CAPSULE)),
              collection: CAPSULE,
              name: name.trim(),
              notes: notes.trim(),
              fields: { ...(existing?.fields ?? {}), garments: JSON.stringify(chosen) },
            },
            existing?.id,
          )
          goBack()
          notify('Capsule saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Capsule removed')
          })
        }
        deleteLabel="Remove this capsule? Your garments are not affected."
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Weekend away" />
        </Field>
        <Field label="Purpose, such as a season or a trip" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={200} />
        </Field>
        <View style={{ gap: space.s }}>
          <Small>{`${pieces(chosen.length)} chosen. Tap a piece to add or remove it.`}</Small>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -gutter }} contentContainerStyle={{ gap: space.s, paddingHorizontal: gutter }}>
            <Chip label="All" selected={category === ''} onPress={() => setCategory('')} />
            {categories.map((c) => (
              <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(category === c ? '' : c)} />
            ))}
          </ScrollView>
        </View>
        {garments.length === 0 ? (
          <EmptyLine>Your wardrobe is empty. Add garments in Wardrobe first, then pick from them here.</EmptyLine>
        ) : shown.length === 0 ? (
          <EmptyLine>No garments in this category.</EmptyLine>
        ) : (
          <GarmentGrid>
            {shown.map((g) => (
              <GarmentTile key={g.id} item={g} selected={chosen.includes(g.id)} onPress={() => toggle(g.id)} />
            ))}
          </GarmentGrid>
        )}
      </FormSheet>
    </>
  )
}
