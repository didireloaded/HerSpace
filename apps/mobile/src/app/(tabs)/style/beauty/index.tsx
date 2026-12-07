import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { tick } from '@/hooks'
import { routineTimeLabels, todayKey, type Routine } from '@/model'
import { SpaceOff } from '@/space-off'
import { errorText, useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { LinkRow } from '@/kit'
import { Action, Checkbox, Empty, IconButton, Screen, Small } from '@/ui'

// B02 Beauty routines. Each checked step is saved in today’s log for that routine.
export function BeautyBody() {
  const p = usePalette()
  const { routines, routineLogs, products, save, notify } = useStore()
  const today = todayKey()

  function toggleStep(routine: Routine, stepId: string) {
    const log = routineLogs.find((l) => l.routineId === routine.id && l.date === today)
    tick()
    const steps = log?.steps.includes(stepId) ? log.steps.filter((s) => s !== stepId) : [...(log?.steps ?? []), stepId]
    void save('routineLog', { routineId: routine.id, date: today, steps }, log?.id).catch((cause) => notify(errorText(cause), true))
  }

  return (
    <>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <Action icon="plus" style={{ flex: 1 }} onPress={() => router.push('/routine')}>
          New routine
        </Action>
        <Action secondary icon="package" style={{ flex: 1 }} onPress={() => router.push('/style/beauty/products')}>
          Products
        </Action>
      </View>
      {routines.length ? (
        routines.map((r) => {
          const log = routineLogs.find((l) => l.routineId === r.id && l.date === today)
          const done = r.steps.filter((s) => log?.steps.includes(s.id)).length
          return (
            <View key={r.id} style={{ borderWidth: 1, borderColor: p.line, borderRadius: radius.control, overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.l, backgroundColor: p.lilac }}>
                <View style={{ flex: 1, paddingVertical: space.s }}>
                  <Text style={[type.rowTitle, { color: p.ink }]}>{r.name}</Text>
                  <Small>{`${routineTimeLabels[r.when]}${r.remind ? ` · reminder ${r.remind}` : ''} · ${done} of ${r.steps.length} today`}</Small>
                </View>
                <IconButton icon="edit" label={`Edit ${r.name}`} onPress={() => router.push({ pathname: '/routine', params: { id: r.id } })} />
              </View>
              {r.steps.map((step, i) => {
                const checked = !!log?.steps.includes(step.id)
                const product = products.find((pr) => pr.id === step.productId)
                return (
                  <View key={step.id} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderTopColor: p.line, paddingRight: space.m }}>
                    <Checkbox checked={checked} label={`${checked ? 'Uncheck' : 'Check off'} ${step.label}`} onPress={() => toggleStep(r, step.id)} />
                    <View style={{ flex: 1, paddingVertical: 6 }}>
                      <Text style={[type.body, { color: checked ? p.muted : p.ink }, checked && { textDecorationLine: 'line-through' }]}>{step.label}</Text>
                      {product ? <Small>{product.name}</Small> : null}
                    </View>
                  </View>
                )
              })}
              {!r.steps.length && <Small style={{ padding: space.l }}>No steps yet. Edit the routine to add some.</Small>}
            </View>
          )
        })
      ) : (
        <Empty icon="sparkle" title="No routines yet" text="Write down the steps you follow, in your own order, and check them off each day." />
      )}
      <View style={{ gap: space.m }}>
        <LinkRow icon="camera" title="Progress gallery" onPress={() => router.push('/style/beauty/progress')} />
        <LinkRow icon="calendar" title="Beauty appointments" onPress={() => router.push('/style/beauty/appointments')} />
        <LinkRow icon="clock" title="Product dates" onPress={() => router.push('/style/beauty/expiry')} />
        <LinkRow icon="droplet" title="Empties" onPress={() => router.push('/style/beauty/empties')} />
        <LinkRow icon="scissors" title="Treatments" onPress={() => router.push('/style/beauty/treatments')} />
        <LinkRow icon="star" title="Fragrance wish list" onPress={() => router.push('/style/beauty/fragrance-wishlist')} />
      </View>
      <Small>Her Space doesn’t give skincare or medical advice. For reactions or concerns, talk to a pharmacist or doctor.</Small>
    </>
  )
}

export default function Beauty() {
  const { profile } = useStore()
  if (!profile.spaces.routines) return <SpaceOff title="Beauty" space="Beauty" />
  return (
    <Screen>
      <BeautyBody />
    </Screen>
  )
}
