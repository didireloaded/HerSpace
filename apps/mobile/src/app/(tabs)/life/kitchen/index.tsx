import { router, type Href } from 'expo-router'
import { Text, View } from 'react-native'
import { goBack } from '@/hooks'
import { CircleButton, Card, LinkRow, TabScreen, Title } from '@/kit'
import { addDays, readDate, todayKey, isUseSoon } from '@/model'
import { useStore } from '@/store'
import { space, usePalette } from '@/theme'
import { Action, ErrorState, LoadingState, Small } from '@/ui'

// Kitchen hub: one primary action, four counts from what you entered, and links to each part.
export default function Kitchen() {
  const p = usePalette()
  const { recipes, mealSlots, groceryItems, stockItems, status, reload } = useStore()
  const today = todayKey()
  const weekStart = addDays(today, -((readDate(today).getDay() + 6) % 7))
  const weekEnd = addDays(weekStart, 6)

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
      <CircleButton icon="back" label="Back to My Life" onPress={goBack} />
      <View style={{ flex: 1 }}>
        <Title>Kitchen</Title>
      </View>
    </View>
  )

  if (status.state === 'loading')
    return (
      <TabScreen header={header}>
        <LoadingState rows={4} />
      </TabScreen>
    )
  if (status.state === 'error')
    return (
      <TabScreen header={header}>
        <ErrorState message={status.message} onRetry={reload} />
      </TabScreen>
    )

  const mealsThisWeek = mealSlots.filter((m) => m.date >= weekStart && m.date <= weekEnd && (m.recipeId || m.label)).length
  const toBuy = groceryItems.filter((item) => !item.done).length
  const useSoon = stockItems.filter((item) => isUseSoon(item.useBy, today)).length

  const stats = [
    { label: 'Meals this week', value: mealsThisWeek },
    { label: 'To buy', value: toBuy },
    { label: 'Use soon', value: useSoon },
  ]

  return (
    <TabScreen header={header}>
      <Small>Recipes, meals and groceries. Everything here is something you typed in.</Small>

      <Action icon="calendar" onPress={() => router.push('/life/kitchen/planner' as Href)}>
        Plan this week
      </Action>

      <Card style={{ flexDirection: 'row', gap: space.l }}>
        {stats.map((stat) => (
          <View key={stat.label} style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 28, lineHeight: 32, fontWeight: '500', color: p.ink, fontVariant: ['tabular-nums'] }}>
              {stat.value}
            </Text>
            <Small>{stat.label}</Small>
          </View>
        ))}
      </Card>

      <View style={{ gap: space.m }}>
        <LinkRow
          icon="journal"
          title="Recipes"
          subtitle={count(recipes.length, 'recipe', 'recipes')}
          onPress={() => router.push('/life/kitchen/recipes' as Href)}
        />
        <LinkRow
          icon="calendar"
          title="Meal planner"
          subtitle={mealsThisWeek ? `${mealsThisWeek} planned this week` : 'Nothing planned this week'}
          onPress={() => router.push('/life/kitchen/planner' as Href)}
        />
        <LinkRow
          icon="bag"
          title="Grocery list"
          subtitle={toBuy ? `${toBuy} to buy` : groceryItems.length ? 'Everything checked off' : 'Nothing on the list'}
          onPress={() => router.push('/life/kitchen/grocery' as Href)}
        />
        <LinkRow
          icon="sparkle"
          title="Cook from what you have"
          subtitle="Recipes that share names with your stock"
          onPress={() => router.push('/life/kitchen/cook-from-stock' as Href)}
        />
        <LinkRow
          icon="sliders"
          title="How I eat"
          subtitle="Your own preferences, for your reference"
          onPress={() => router.push('/life/kitchen/diet' as Href)}
        />
        <LinkRow
          icon="package"
          title="Fridge and pantry"
          subtitle={stockItems.length ? count(stockItems.length, 'item', 'items') : 'Nothing added yet'}
          onPress={() => router.push('/life/kitchen/stock' as Href)}
        />
      </View>
    </TabScreen>
  )
}

function count(n: number, one: string, many: string) {
  return n ? `${n} ${n === 1 ? one : many}` : 'None yet'
}
