import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { Card, DateRail } from '@/kit'
import { addDays, dateLabel, meals, mealLabels, readDate, relativeDay, shortDate, todayKey, type Meal } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, IconButton, LoadingState, Screen, SectionHead, Small } from '@/ui'

// Weekly meal planner. Each meal is a calendar event too, so it shows in Tasks with the rest of the day.
export default function Planner() {
  const p = usePalette()
  const { recipes, mealSlots, status, reload } = useStore()
  const today = todayKey()
  const [day, setDay] = useState(today)
  const weekStart = addDays(day, -((readDate(day).getDay() + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const weekEnd = week[6]!

  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>

  const slotFor = (meal: Meal) => mealSlots.find((m) => m.date === day && m.meal === meal)
  const planned = mealSlots.filter((m) => m.date >= weekStart && m.date <= weekEnd && (m.recipeId || m.label))
  const recipeMeals = planned.filter((m) => m.recipeId && recipes.some((r) => r.id === m.recipeId))

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="back" label="Previous week" onPress={() => setDay(addDays(day, -7))} />
        <Text style={[type.rowTitle, { color: p.ink }]}>{`${shortDate(weekStart)} to ${shortDate(weekEnd)}`}</Text>
        <IconButton icon="forward" label="Next week" onPress={() => setDay(addDays(day, 7))} />
      </View>

      <DateRail days={week} value={day} onChange={setDay} today={today} />

      <View style={{ gap: space.m }}>
        <SectionHead title={relativeDay(day, today)}>
          <Small>{dateLabel(day)}</Small>
        </SectionHead>
        {meals.map((meal) => {
          const slot = slotFor(meal)
          const recipe = slot?.recipeId ? recipes.find((r) => r.id === slot.recipeId) : undefined
          const value = recipe?.title || slot?.label || ''
          return (
            <Card
              key={meal}
              label={`${mealLabels[meal]}, ${value || 'not planned'}`}
              onPress={() => router.push(`/life/kitchen/meal-slot?date=${day}&meal=${meal}` as Href)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.small, { color: p.muted }]}>{mealLabels[meal]}</Text>
                <Text numberOfLines={2} style={[type.rowTitle, { color: value ? p.ink : p.muted }]}>
                  {value || 'Add a meal'}
                </Text>
              </View>
              <Icon name={value ? 'right' : 'plus'} size={18} color={value ? p.muted : p.accent} />
            </Card>
          )
        })}
      </View>

      <View style={{ gap: space.s }}>
        <Small>{`${planned.length} of ${meals.length * 7} meals planned this week`}</Small>
        <Action
          secondary
          icon="bag"
          disabled={!recipeMeals.length}
          onPress={() => router.push(`/life/kitchen/grocery-draft?from=${weekStart}&to=${weekEnd}` as Href)}
        >
          Build a grocery list for this week
        </Action>
      </View>
      <Pressable accessibilityRole="link" onPress={() => router.push('/life/kitchen/recipes' as Href)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: p.accent, fontSize: 15, fontWeight: '600' }}>Open recipes</Text>
      </Pressable>
    </Screen>
  )
}
