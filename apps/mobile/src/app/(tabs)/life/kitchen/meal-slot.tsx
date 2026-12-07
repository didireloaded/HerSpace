import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { Icon } from '@/icons'
import { goBack } from '@/hooks'
import { isDateKey, isMeal, mealLabels, mealTimes, shortDate, dateLabel, type Meal } from '@/model'
import { useStore } from '@/store'
import { space, usePalette } from '@/theme'
import { ErrorState, Field, FormSheet, Input, ListGroup, LoadingState, NotFoundState, Row, Screen, Small } from '@/ui'

// One meal on one day. Saving also sets the calendar event for that meal, so Tasks and the calendar match.
export default function MealSlotSheet() {
  const params = useLocalSearchParams<{ date?: string; meal?: string }>()
  const { status, reload } = useStore()
  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>
  if (!isDateKey(params.date ?? '') || !isMeal(params.meal))
    return (
      <Screen>
        <NotFoundState what="meal" onBack={goBack} />
      </Screen>
    )
  return <MealForm date={params.date!} meal={params.meal} />
}

function MealForm({ date, meal }: { date: string; meal: Meal }) {
  const p = usePalette()
  const { recipes, mealSlots, plans, save, remove, notify } = useStore()
  const existing = mealSlots.find((m) => m.date === date && m.meal === meal)
  const calendarEvent = existing ? plans.find((x) => x.id === existing.planId) : undefined
  const [recipeId, setRecipeId] = useState(existing?.recipeId ?? '')
  const [label, setLabel] = useState(existing?.label ?? '')

  function validate() {
    if (recipeId && !recipes.some((r) => r.id === recipeId)) return 'That recipe was removed. Choose another.'
    if (!recipeId && !label.trim()) return 'Choose a recipe or type a meal.'
    return ''
  }

  return (
    <>
      <Stack.Screen options={{ title: `${mealLabels[meal]}, ${shortDate(date)}` }} />
      <FormSheet
        submit="Save meal"
        onSubmit={async () => {
          const problem = validate()
          if (problem) return problem
          const recipe = recipes.find((r) => r.id === recipeId)
          const title = `${mealLabels[meal]}: ${recipe?.title ?? label.trim()}`
          const event = await save(
            'plan',
            {
              title,
              date,
              time: mealTimes[meal],
              end: '',
              location: '',
              kind: 'event',
              notes: 'Meal planned in Kitchen',
              outfitId: '',
              remind: null,
            },
            calendarEvent?.id,
          )
          await save(
            'mealSlot',
            { date, meal, recipeId: recipe?.id ?? '', label: recipe ? '' : label.trim(), planId: event.id },
            existing?.id,
          )
          goBack()
          notify('Meal saved')
        }}
        onDelete={
          existing &&
          (async () => {
            if (calendarEvent) await remove('plan', calendarEvent.id)
            await remove('mealSlot', existing.id)
            goBack()
            notify('Meal removed')
          })
        }
        deleteLabel="Remove this meal? Its calendar event goes too."
      >
        <Small>{dateLabel(date)}</Small>

        <Field label="Recipe">
          <ListGroup>
            <Row
              title="No recipe"
              subtitle="Type the meal below"
              onPress={() => setRecipeId('')}
              right={recipeId ? <View style={{ width: 18 }} /> : <Icon name="check" size={18} color={p.accent} />}
            />
            {recipes.map((r) => (
              <Row
                key={r.id}
                title={r.title}
                subtitle={`${r.ingredients.length} ${r.ingredients.length === 1 ? 'ingredient' : 'ingredients'}`}
                onPress={() => setRecipeId(r.id)}
                right={recipeId === r.id ? <Icon name="check" size={18} color={p.accent} /> : <View style={{ width: 18 }} />}
              />
            ))}
          </ListGroup>
          {!recipes.length ? <Small style={{ marginTop: space.s }}>Add recipes first to plan them here. You can still type a meal.</Small> : null}
        </Field>

        {!recipeId ? (
          <Field label="Meal">
            <Input value={label} onChangeText={setLabel} placeholder="Leftover pasta" maxLength={100} autoFocus={!existing} />
          </Field>
        ) : null}
      </FormSheet>
    </>
  )
}
