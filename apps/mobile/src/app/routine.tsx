import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { routineTimeLabels, routineTimes, type RoutineTime, type Step } from '@/model'
import { ReminderHint } from '@/reminder-hint'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Choices, Field, FieldLabel, FormSheet, IconButton, Input, MoveButtons, Small, TextAction, TimeField, moveItem } from '@/ui'

// B03 Routine editor. Steps reorder with buttons; each can link to a product on your shelf.
export default function RoutineSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { routines, products, save, remove, notify } = useStore()
  const routine = routines.find((r) => r.id === id)
  const [name, setName] = useState(routine?.name ?? '')
  const [when, setWhen] = useState<RoutineTime>(routine?.when ?? 'evening')
  const [steps, setSteps] = useState<Step[]>(routine?.steps ?? [])
  const [remind, setRemind] = useState(routine?.remind ?? '')
  const [linking, setLinking] = useState('')
  const shelf = products.filter((p) => p.status === 'active')
  const update = (stepId: string, patch: Partial<Step>) => setSteps((all) => all.map((s) => (s.id === stepId ? { ...s, ...patch } : s)))
  return (
    <>
      <Stack.Screen options={{ title: routine ? 'Edit routine' : 'New routine' }} />
      <FormSheet
        submit="Save routine"
        onSubmit={async () => {
          if (!name.trim()) return 'Give the routine a name.'
          const clean = steps.filter((s) => s.label.trim()).map((s) => ({ ...s, label: s.label.trim() }))
          if (!clean.length) return 'Add at least one step.'
          await save('routine', { name: name.trim(), when, steps: clean, remind }, routine?.id)
          goBack()
          notify('Routine saved')
        }}
        onDelete={
          routine &&
          (async () => {
            await remove('routine', routine.id)
            goBack()
            notify('Routine deleted')
          })
        }
        deleteLabel="Delete this routine? Past check-offs are kept."
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} placeholder="Evening skincare" maxLength={60} autoFocus={!routine} />
        </Field>
        <Choices label="When" options={routineTimes} labels={routineTimeLabels} value={when} onChange={setWhen} />
        <View style={{ gap: space.s }}>
          <FieldLabel label="Steps, in order" />
          {steps.map((step, i) => {
            const product = products.find((p) => p.id === step.productId)
            return (
              <View key={step.id} style={{ gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                  <Input
                    value={step.label}
                    onChangeText={(label) => update(step.id, { label })}
                    accessibilityLabel={`Step ${i + 1}`}
                    placeholder={`Step ${i + 1}`}
                    maxLength={80}
                    style={{ flex: 1 }}
                    autoFocus={!step.label}
                  />
                  <MoveButtons label={step.label || `step ${i + 1}`} index={i} count={steps.length} onMove={(a, b) => setSteps((all) => moveItem(all, a, b))} />
                  <IconButton icon="x" label={`Remove step ${i + 1}`} onPress={() => setSteps((all) => all.filter((s) => s.id !== step.id))} />
                </View>
                {shelf.length > 0 && (
                  <View style={{ paddingLeft: space.xs }}>
                    {linking === step.id ? (
                      <Choices
                        label="Product for this step"
                        optional
                        options={['', ...shelf.map((p) => p.id)]}
                        labels={Object.fromEntries([['', 'None'], ...shelf.map((p) => [p.id, p.name])])}
                        value={step.productId}
                        onChange={(productId) => {
                          update(step.id, { productId })
                          setLinking('')
                        }}
                      />
                    ) : (
                      <TextAction icon="link" onPress={() => setLinking(step.id)}>
                        {product ? `Product: ${product.name}` : 'Link a product'}
                      </TextAction>
                    )}
                  </View>
                )}
              </View>
            )
          })}
          {steps.length < 20 && (
            <TextAction icon="plus" onPress={() => setSteps((all) => [...all, { id: randomUUID(), label: '', productId: '' }])}>
              Add step
            </TextAction>
          )}
        </View>
        <TimeField label="Daily reminder" value={remind} onChange={setRemind} optional />
        {remind ? <ReminderHint category="routines" /> : <Small>No reminder unless you add one.</Small>}
      </FormSheet>
    </>
  )
}
