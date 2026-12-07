import { TabStack } from '@/nav'

// Kitchen lives under My Life. Its hub draws its own header; every pushed screen keeps a native back button.
export const unstable_settings = { anchor: 'index' }

export default function Layout() {
  return (
    <TabStack
      titles={{
        'recipes/index': 'Recipes',
        'recipes/[id]': 'Recipe',
        'recipe-form': 'Recipe',
        planner: 'Meal planner',
        'meal-slot': 'Meal',
        grocery: 'Grocery list',
        'grocery-item': 'Grocery item',
        'grocery-draft': 'Add to list',
        'put-away': 'Put away',
        'shop-task': 'Shopping reminder',
        stock: 'Fridge and pantry',
        'stock-item': 'Item',
        'stock-use': 'Use some',
      }}
    />
  )
}
