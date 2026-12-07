import { router, Stack, type Href } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { StatusChip } from '@/kit'
import { matchRecipes, type RecipeMatch } from '@/kitchen-match'
import { isUseSoon, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Empty, ErrorState, LoadingState, Screen, Small } from '@/ui'

// FOOD-08 and FOOD-13: recipes ordered by how few ingredients you lack. Matches names on this phone only;
// it does not check amounts, freshness or allergens, and sends nothing anywhere.
export default function CookFromStock() {
  const { recipes, stockItems, status, reload } = useStore()
  const [soonFirst, setSoonFirst] = useState(false)
  const today = todayKey()

  const matches = useMemo(() => {
    const all = matchRecipes(recipes, stockItems, (item) => isUseSoon(item.useBy, today)).filter((m) => m.have.length > 0)
    return all.sort(
      (a, b) =>
        (soonFirst ? Number(b.usesSoon) - Number(a.usesSoon) : 0) ||
        a.missing.length - b.missing.length ||
        a.recipe.title.localeCompare(b.recipe.title),
    )
  }, [recipes, stockItems, today, soonFirst])

  const title = <Stack.Screen options={{ title: 'Cook from stock' }} />
  if (status.state === 'loading') return <Screen>{title}<LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen>{title}<ErrorState message={status.message} onRetry={reload} /></Screen>

  return (
    <Screen>
      {title}
      <Small>Matches ingredient names with what is in your fridge and pantry. It does not check amounts, freshness or allergens.</Small>

      {recipes.length && stockItems.length ? (
        <View style={{ flexDirection: 'row', gap: space.s }}>
          <StatusChip label="Use soon first" selected={soonFirst} onPress={() => setSoonFirst((v) => !v)} />
        </View>
      ) : null}

      {!recipes.length ? (
        <Empty icon="journal" title="No recipes yet" text="Add a recipe you typed or pasted, then come back. Nothing is filled in for you." />
      ) : !stockItems.length ? (
        <Empty icon="package" title="Nothing in stock yet" text="Add what is in your fridge and pantry. Nothing is filled in for you." />
      ) : !matches.length ? (
        <Empty
          icon="search"
          title="No recipe matches your stock"
          text="No ingredient name in your recipes matches a stock item with something left. Check the spelling in both places."
        />
      ) : (
        <View style={{ gap: space.m }}>
          {matches.map((m) => (
            <MatchRow key={m.recipe.id} match={m} />
          ))}
        </View>
      )}
    </Screen>
  )
}

function MatchRow({ match }: { match: RecipeMatch }) {
  const p = usePalette()
  const summary = `You have ${match.have.length} of ${match.total} ingredients`
  const missing = match.missing.length ? `Missing: ${match.missing.join(', ')}` : 'Nothing missing'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${match.recipe.title}. ${summary}. ${missing}${match.usesSoon ? '. Uses stock to use soon' : ''}`}
      onPress={() => router.push(`/life/kitchen/recipes/${match.recipe.id}` as Href)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.m,
        minHeight: 64,
        padding: space.l,
        borderRadius: 24,
        backgroundColor: pressed ? p.fill : p.surface,
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink }]}>
          {match.recipe.title}
        </Text>
        <Small>{summary}</Small>
        <Small>{match.usesSoon ? `${missing}  ·  Uses stock to use soon` : missing}</Small>
      </View>
      <Icon name="right" size={18} color={p.muted} />
    </Pressable>
  )
}
