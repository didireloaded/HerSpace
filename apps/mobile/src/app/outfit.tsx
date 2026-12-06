import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { CanvasLayer } from '@/canvas'
import { goBack, leaveSheetFor } from '@/hooks'
import { occasions, seasons, type Layer, type Occasion, type Season } from '@/model'
import { defaultLayer, GarmentGrid, GarmentTile, layersFor } from '@/parts'
import { useStore } from '@/store'
import { radius, space, usePalette } from '@/theme'
import {
  Action,
  Chip,
  Empty,
  Field,
  FieldLabel,
  FormSheet,
  IconButton,
  Input,
  ListGroup,
  MoveButtons,
  MultiChoices,
  Row,
  Small,
  moveItem,
} from '@/ui'

// W07 Outfit builder. Arrange pieces on the canvas by touch, or use the layer list and
// buttons below it, which do everything the gestures do.
export default function OutfitBuilder() {
  const params = useLocalSearchParams<{ id?: string; with?: string }>()
  const p = usePalette()
  const { outfits, garments, save, remove, notify } = useStore()
  const outfit = outfits.find((o) => o.id === params.id)
  const [name, setName] = useState(outfit?.name ?? '')
  const [layers, setLayers] = useState<Layer[]>(() => {
    if (outfit) return layersFor(outfit).filter((l) => garments.some((g) => g.id === l.id))
    const start = params.with && garments.some((g) => g.id === params.with) ? [params.with] : []
    return start.map((id, i) => defaultLayer(id, i, start.length))
  })
  const [outfitSeasons, setSeasons] = useState<Season[]>(outfit?.seasons ?? [])
  const [outfitOccasions, setOccasions] = useState<Occasion[]>(outfit?.occasions ?? [])
  const [selected, setSelected] = useState(layers.at(-1)?.id ?? '')
  const [width, setWidth] = useState(0)
  const [picking, setPicking] = useState(!outfit && layers.length === 0)
  const current = layers.find((l) => l.id === selected)
  const index = layers.findIndex((l) => l.id === selected)
  const nameOf = (id: string) => garments.find((g) => g.id === id)?.name ?? 'Item'
  const choosable = garments.filter((g) => g.status !== 'archived')

  function change(next: Layer) {
    setLayers((all) => all.map((l) => (l.id === next.id ? next : l)))
  }
  function adjust(patch: (l: Layer) => Partial<Layer>) {
    if (current) change({ ...current, ...patch(current) })
  }
  function togglePiece(id: string) {
    setLayers((all) => {
      if (all.some((l) => l.id === id)) return all.filter((l) => l.id !== id)
      // Each new piece lands a step down and right of the last, so none hides another.
      const step = (all.length % 3) * 0.18
      const next = [...all, { ...defaultLayer(id, all.length, all.length + 1), x: 0.32 + step, y: 0.32 + step }]
      setSelected(id)
      return next
    })
  }

  return (
    <>
      <Stack.Screen options={{ title: outfit ? 'Edit outfit' : 'Outfit builder' }} />
      <FormSheet
        submit="Save outfit"
        onSubmit={async () => {
          const label = name.trim()
          if (!label) return 'Enter a name for this look.'
          if (!layers.length) return 'Add at least one piece from your wardrobe.'
          const saved = await save(
            'outfit',
            {
              name: label,
              items: layers.map((l) => l.id),
              layout: layers,
              seasons: outfitSeasons,
              occasions: outfitOccasions,
              archived: outfit?.archived ?? false,
            },
            outfit?.id,
          )
          notify('Outfit saved')
          if (outfit) goBack()
          else leaveSheetFor({ pathname: '/style/outfits/[id]', params: { id: saved.id } })
        }}
        onDelete={
          outfit &&
          (async () => {
            await remove('outfit', outfit.id)
            router.dismissTo('/style/outfits')
            notify('Outfit deleted')
          })
        }
        deleteLabel="Delete this outfit? Your clothes stay in your wardrobe."
      >
        <Field label="Look name">
          <Input value={name} onChangeText={setName} placeholder="Cream knit and denim" maxLength={80} />
        </Field>

        {garments.length === 0 ? (
          <Empty icon="shirt" title="No clothing yet" text="Add clothing to your wardrobe before creating an outfit.">
            <Action secondary icon="plus" onPress={() => router.replace('/garment-add')}>
              Add clothing
            </Action>
          </Empty>
        ) : (
          <>
            <View
              onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
              accessibilityLabel={`Outfit canvas with ${layers.length} ${layers.length === 1 ? 'piece' : 'pieces'}. Use the layer list below to arrange pieces without gestures.`}
              style={{ aspectRatio: 1, borderRadius: radius.media, backgroundColor: p.fill, overflow: 'hidden' }}
            >
              {width > 0 &&
                layers.map((layer) => {
                  const item = garments.find((g) => g.id === layer.id)
                  return item ? (
                    <CanvasLayer key={layer.id} layer={layer} item={item} width={width} selected={layer.id === selected} onSelect={setSelected} onChange={change} />
                  ) : null
                })}
              {layers.length === 0 && (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
                  <Small>Choose pieces below and they appear here.</Small>
                </View>
              )}
            </View>
            <Small>Drag to move. Pinch to resize. Twist with two fingers to rotate.</Small>

            {current && (
              <View style={{ gap: space.xs }}>
                <FieldLabel label={`Selected: ${nameOf(current.id)}`} />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  <IconButton icon="back" label="Move left" onPress={() => adjust((l) => ({ x: Math.max(0, l.x - 0.04) }))} />
                  <IconButton icon="forward" label="Move right" onPress={() => adjust((l) => ({ x: Math.min(1, l.x + 0.04) }))} />
                  <IconButton icon="up" label="Move up" onPress={() => adjust((l) => ({ y: Math.max(0, l.y - 0.04) }))} />
                  <IconButton icon="down" label="Move down" onPress={() => adjust((l) => ({ y: Math.min(1, l.y + 0.04) }))} />
                  <IconButton icon="smaller" label="Make smaller" onPress={() => adjust((l) => ({ scale: Math.max(0.4, l.scale - 0.1) }))} />
                  <IconButton icon="bigger" label="Make bigger" onPress={() => adjust((l) => ({ scale: Math.min(2.2, l.scale + 0.1) }))} />
                  <IconButton icon="rotateLeft" label="Rotate left" onPress={() => adjust((l) => ({ rotation: l.rotation - 15 }))} />
                  <IconButton icon="rotateRight" label="Rotate right" onPress={() => adjust((l) => ({ rotation: l.rotation + 15 }))} />
                </View>
              </View>
            )}

            {layers.length > 0 && (
              <View style={{ gap: space.xs }}>
                <FieldLabel label="Layers, back to front" />
                <ListGroup boxed>
                  {layers.map((l, i) => (
                    <Row
                      key={l.id}
                      title={nameOf(l.id)}
                      subtitle={l.id === selected ? 'Selected' : undefined}
                      onPress={() => setSelected(l.id)}
                      right={
                        <View style={{ flexDirection: 'row' }}>
                          <MoveButtons label={nameOf(l.id)} index={i} count={layers.length} onMove={(a, b) => setLayers((all) => moveItem(all, a, b))} />
                          <IconButton icon="x" label={`Remove ${nameOf(l.id)}`} tint={p.danger} onPress={() => togglePiece(l.id)} />
                        </View>
                      }
                    />
                  ))}
                </ListGroup>
                {index >= 0 && <Small>{`“${nameOf(selected)}” is layer ${index + 1} of ${layers.length}. Move it down the list to bring it to the front.`}</Small>}
              </View>
            )}

            <View style={{ gap: space.s }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <FieldLabel label={`Pieces (${layers.length} chosen)`} />
                <Chip label={picking ? 'Hide wardrobe' : 'Choose pieces'} selected={picking} onPress={() => setPicking((v) => !v)} />
              </View>
              {picking && (
                <GarmentGrid>
                  {choosable.map((item) => (
                    <GarmentTile key={item.id} item={item} selected={layers.some((l) => l.id === item.id)} onPress={() => togglePiece(item.id)} />
                  ))}
                </GarmentGrid>
              )}
            </View>
          </>
        )}
        <MultiChoices label="Seasons" optional options={seasons} value={outfitSeasons} onChange={setSeasons} />
        <MultiChoices label="Occasions" optional options={occasions} value={outfitOccasions} onChange={(v) => setOccasions(v)} />
      </FormSheet>
    </>
  )
}

