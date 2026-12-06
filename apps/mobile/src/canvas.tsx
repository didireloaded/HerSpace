import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useRotationGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { categoryTones, type Garment, type Layer } from './model'
import { GarmentArt, tileSize } from './parts'
import { radius, toneColors, usePalette } from './theme'

const clamp = (v: number, lo: number, hi: number) => {
  'worklet'
  return Math.min(hi, Math.max(lo, v))
}

// One draggable piece on the outfit canvas. Drag moves, pinch resizes, two-finger twist
// rotates. Values are fractions of the canvas so the saved layout fits any screen.
export function CanvasLayer({
  layer,
  item,
  width,
  selected,
  onSelect,
  onChange,
}: {
  layer: Layer
  item: Garment
  width: number
  selected: boolean
  onSelect: (id: string) => void
  onChange: (layer: Layer) => void
}) {
  const p = usePalette()
  const x = useSharedValue(layer.x)
  const y = useSharedValue(layer.y)
  const s = useSharedValue(layer.scale)
  const r = useSharedValue(layer.rotation)
  const startS = useSharedValue(layer.scale)
  const startR = useSharedValue(layer.rotation)

  // Toolbar and list edits change the layer from outside; follow them.
  useEffect(() => {
    x.set(layer.x)
    y.set(layer.y)
    s.set(layer.scale)
    r.set(layer.rotation)
  }, [layer, x, y, s, r])

  const commit = () => onChange({ id: layer.id, x: x.get(), y: y.get(), scale: s.get(), rotation: r.get() })
  const select = () => onSelect(layer.id)

  const pan = usePanGesture({
    onActivate: () => {
      'worklet'
      scheduleOnRN(select)
    },
    onUpdate: (e) => {
      'worklet'
      x.set(clamp(x.get() + e.changeX / width, 0, 1))
      y.set(clamp(y.get() + e.changeY / width, 0, 1))
    },
    onDeactivate: () => {
      'worklet'
      scheduleOnRN(commit)
    },
  })
  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet'
      startS.set(s.get())
    },
    onUpdate: (e) => {
      'worklet'
      s.set(clamp(startS.get() * e.scale, 0.4, 2.2))
    },
    onDeactivate: () => {
      'worklet'
      scheduleOnRN(commit)
    },
  })
  const rotate = useRotationGesture({
    onActivate: () => {
      'worklet'
      startR.set(r.get())
    },
    onUpdate: (e) => {
      'worklet'
      r.set(startR.get() + (e.rotation * 180) / Math.PI)
    },
    onDeactivate: () => {
      'worklet'
      scheduleOnRN(commit)
    },
  })
  const tap = useTapGesture({
    onActivate: () => {
      'worklet'
      scheduleOnRN(select)
    },
  })
  const gesture = useSimultaneousGestures(pan, pinch, rotate, tap)

  const style = useAnimatedStyle(() => {
    const size = tileSize * s.get() * width
    return {
      width: size,
      height: size,
      left: x.get() * width - size / 2,
      top: y.get() * width - size / 2,
      transform: [{ rotate: `${r.get()}deg` }],
    }
  })

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          styles.layer,
          { backgroundColor: toneColors(p, categoryTones[item.category]).bg },
          selected && { borderWidth: 2, borderColor: p.accent },
          style,
        ]}
      >
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.center}>
            <GarmentArt item={item} size={32} />
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', borderRadius: radius.field, overflow: 'hidden' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
