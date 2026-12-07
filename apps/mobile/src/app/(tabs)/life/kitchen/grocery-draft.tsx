import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { amountText, groceryChanges, mergeAmountLines, sameThing, shortDate, type AmountLine, type Recipe } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Checkbox, Empty, ErrorState, FormSheet, LoadingState, NotFoundState, Notice, Screen, Small } from '@/ui'

// Draft of what a recipe or a week of meals needs. Nothing reaches the grocery list until you confirm.
export default function GroceryDraft() {
  const params = useLocalSearchParams<{ recipeId?: string; from?: string; to?: string }>()
  const { recipes, mealSlots, status, reload } = useStore()
  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>

  let used: Recipe[] = []
  let heading = ''
  if (params.recipeId) {
    const recipe = recipes.find((r) => r.id === params.recipeId)
    if (!recipe)
      return (
        <Screen>
          <NotFoundState what="recipe" onBack={goBack} />
        </Screen>
      )
    used = [recipe]
    heading = recipe.title
  } else if (params.from && params.to) {
    // One entry per planned meal, so a recipe cooked twice counts twice.
    used = mealSlots
      .filter((m) => m.date >= params.from! && m.date <= params.to! && m.recipeId)
      .flatMap((m) => recipes.filter((r) => r.id === m.recipeId))
    heading = `${shortDate(params.from)} to ${shortDate(params.to)}`
  } else {
    return (
      <Screen>
        <NotFoundState what="list" onBack={goBack} />
      </Screen>
    )
  }

  const lines: AmountLine[] = used.flatMap((r) => r.ingredients.map((i) => ({ name: i.name, quantity: i.quantity, unit: i.unit })))
  return <Draft lines={mergeAmountLines(lines)} heading={heading} />
}

const keyOf = (line: AmountLine) => `${line.name.toLowerCase()}|${line.unit}`

function Draft({ lines, heading }: { lines: AmountLine[]; heading: string }) {
  const p = usePalette()
  const { groceryItems, save, notify } = useStore()
  const [off, setOff] = useState<Record<string, true>>({})
  const chosen = lines.filter((line) => !off[keyOf(line)])

  if (!lines.length)
    return (
      <Screen>
        <Empty
          icon="bag"
          title="Nothing to add"
          text="These recipes have no ingredients yet, or the week has no planned meals with a recipe."
        />
      </Screen>
    )

  return (
    <FormSheet
      submit={chosen.length ? `Add ${chosen.length} ${chosen.length === 1 ? 'item' : 'items'} to the list` : 'Add to the list'}
      onSubmit={async () => {
        if (!chosen.length) return 'Choose at least one item to add.'
        const { updates, creates } = groceryChanges(groceryItems, chosen)
        for (const update of updates) {
          const hit = groceryItems.find((g) => g.id === update.id)
          if (hit) await save('groceryItem', { ...stripMeta(hit), quantity: update.quantity, done: false }, hit.id)
        }
        for (const line of creates)
          await save('groceryItem', { name: line.name, quantity: line.quantity, unit: line.unit, done: false, notes: '' })
        goBack()
        const total = updates.length + creates.length
        notify(`${total} ${total === 1 ? 'item' : 'items'} added to your list`)
      }}
    >
      <View style={{ gap: space.xs }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>{heading}</Text>
        <Small>Amounts with the same name and a compatible unit are added together.</Small>
      </View>
      <Notice title="Nothing is bought or taken from stock">Items join your list only after you confirm here.</Notice>
      <View style={{ gap: space.s }}>
        {lines.map((line) => {
          const key = keyOf(line)
          const on = !off[key]
          const existing = groceryItems.find((g) => sameThing(g, line))
          const amount = amountText(line.quantity, line.unit)
          return (
            <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 52 }}>
              <Checkbox
                checked={on}
                label={`${on ? 'Leave out' : 'Add'} ${line.name}`}
                onPress={() =>
                  setOff((current) => {
                    const next = { ...current }
                    if (next[key]) delete next[key]
                    else next[key] = true
                    return next
                  })
                }
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.rowTitle, { color: on ? p.ink : p.muted }]}>{line.name}</Text>
                <Small>{[amount, existing ? 'already on your list, amounts add up' : ''].filter(Boolean).join('  ·  ')}</Small>
              </View>
            </View>
          )
        })}
      </View>
    </FormSheet>
  )
}
