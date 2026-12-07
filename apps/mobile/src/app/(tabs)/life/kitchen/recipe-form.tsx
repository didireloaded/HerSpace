import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { isHttpsUrl, normalizeUnit, type Recipe, type RecipeIngredient } from '@/model'
import { useStore } from '@/store'
import { space } from '@/theme'
import {
  Action,
  ErrorState,
  Field,
  FieldLabel,
  FormSheet,
  IconButton,
  Input,
  LoadingState,
  NotFoundState,
  Screen,
  Small,
  SwitchField,
} from '@/ui'

// Recipe editor. Everything here is typed by you. Source name and link are credit, not content.
export default function RecipeForm() {
  const params = useLocalSearchParams<{ id?: string }>()
  const { recipes, status, reload } = useStore()
  if (status.state === 'loading')
    return (
      <Screen>
        <LoadingState rows={3} />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  const recipe = recipes.find((r) => r.id === params.id)
  if (params.id && !recipe)
    return (
      <Screen>
        <NotFoundState what="recipe" onBack={goBack} />
      </Screen>
    )
  return <RecipeEditor recipe={recipe} />
}

type Row = { key: number; id: string; name: string; qty: string; unit: string }

function toRow(item: RecipeIngredient, key: number): Row {
  return { key, id: item.id, name: item.name, qty: item.quantity === null ? '' : String(item.quantity), unit: item.unit }
}

function RecipeEditor({ recipe }: { recipe?: Recipe }) {
  const { save, remove, notify } = useStore()
  const nextKey = useRef(recipe?.ingredients.length ?? 0)
  const [title, setTitle] = useState(recipe?.title ?? '')
  const [servings, setServings] = useState(recipe?.servings ? String(recipe.servings) : '')
  const [rows, setRows] = useState<Row[]>(() => (recipe?.ingredients ?? []).map((item, key) => toRow(item, key)))
  const [method, setMethod] = useState(recipe?.method ?? '')
  const [sourceName, setSourceName] = useState(recipe?.sourceName ?? '')
  const [sourceLink, setSourceLink] = useState(recipe?.sourceLink ?? '')
  const [notes, setNotes] = useState(recipe?.notes ?? '')
  const [favourite, setFavourite] = useState(recipe?.favourite ?? false)

  const update = (key: number, patch: Partial<Row>) =>
    setRows((all) => all.map((row) => (row.key === key ? { ...row, ...patch } : row)))

  function addRow() {
    const key = nextKey.current++
    setRows((all) => [...all, { key, id: randomUUID(), name: '', qty: '', unit: '' }])
  }

  // Returns the ingredient list ready to save, or the first problem found.
  function readIngredients(): RecipeIngredient[] | string {
    const out: RecipeIngredient[] = []
    for (const row of rows) {
      const name = row.name.trim()
      const amount = row.qty.trim()
      if (!name) {
        if (amount) return 'Add a name for each amount you entered.'
        continue
      }
      let quantity: number | null = null
      if (amount) {
        quantity = Number(amount.replace(',', '.'))
        if (!Number.isFinite(quantity) || quantity <= 0) return `The amount for ${name} needs to be a number above 0.`
      }
      out.push({ id: row.id, name, quantity, unit: normalizeUnit(row.unit) })
    }
    return out
  }

  function validate(): string | RecipeIngredient[] {
    if (!title.trim()) return 'Enter a name for this recipe.'
    if (servings.trim() && !/^\d{1,2}$/.test(servings.trim())) return 'Servings needs a whole number, like 4.'
    if (sourceLink.trim() && !isHttpsUrl(sourceLink.trim())) return 'Use a full link that starts with https://.'
    return readIngredients()
  }

  return (
    <>
      <Stack.Screen options={{ title: recipe ? 'Edit recipe' : 'New recipe' }} />
      <FormSheet
        submit="Save recipe"
        onSubmit={async () => {
          const checked = validate()
          if (typeof checked === 'string') return checked
          await save(
            'recipe',
            {
              title: title.trim(),
              servings: servings.trim() ? Number(servings.trim()) : null,
              ingredients: checked,
              method: method.trim(),
              sourceName: sourceName.trim(),
              sourceLink: sourceLink.trim(),
              favourite,
              notes: notes.trim(),
            },
            recipe?.id,
          )
          goBack()
          notify('Recipe saved')
        }}
        onDelete={
          recipe &&
          (async () => {
            await remove('recipe', recipe.id)
            goBack()
            notify('Recipe deleted')
          })
        }
        deleteLabel="Delete this recipe? Grocery items already added stay on your list."
      >
        <Field label="Recipe name">
          <Input value={title} onChangeText={setTitle} placeholder="Lentil soup" maxLength={100} autoFocus={!recipe} />
        </Field>
        <Field label="Serves" optional>
          <Input value={servings} onChangeText={setServings} placeholder="4" keyboardType="number-pad" maxLength={2} style={{ width: 96 }} />
        </Field>

        <View style={{ gap: space.s }}>
          <FieldLabel label="Ingredients" optional />
          {rows.map((row) => (
            <View key={row.key} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
              <Input
                value={row.name}
                onChangeText={(name) => update(row.key, { name })}
                placeholder="Ingredient"
                accessibilityLabel="Ingredient name"
                maxLength={80}
                style={{ flex: 1, minWidth: 0 }}
              />
              <Input
                value={row.qty}
                onChangeText={(qty) => update(row.key, { qty })}
                placeholder="Amount"
                accessibilityLabel="Amount"
                keyboardType="decimal-pad"
                maxLength={8}
                style={{ width: 80 }}
              />
              <Input
                value={row.unit}
                onChangeText={(unit) => update(row.key, { unit })}
                placeholder="Unit"
                accessibilityLabel="Unit, like g, tbsp or pcs"
                autoCapitalize="none"
                maxLength={12}
                style={{ width: 72 }}
              />
              <IconButton icon="x" label="Remove ingredient" onPress={() => setRows((all) => all.filter((r) => r.key !== row.key))} />
            </View>
          ))}
          <Action secondary icon="plus" onPress={addRow}>
            Add ingredient
          </Action>
          <Small>Units like g, kg, ml, l, tsp, tbsp, cup, pcs, can, pack and pinch add up on the grocery list.</Small>
        </View>

        <Field label="Method" optional>
          <Input value={method} onChangeText={setMethod} placeholder="Your own steps" maxLength={5000} multiline />
        </Field>
        <Field label="Where you found it" optional>
          <Input value={sourceName} onChangeText={setSourceName} placeholder="Gran’s cookbook" maxLength={120} />
        </Field>
        <Field label="Link to that page" optional>
          <Input
            value={sourceLink}
            onChangeText={setSourceLink}
            placeholder="https://"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={300}
          />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={1000} multiline />
        </Field>
        <SwitchField label="Favourite" value={favourite} onChange={setFavourite} detail="Shows first in your recipes" />
      </FormSheet>
    </>
  )
}
