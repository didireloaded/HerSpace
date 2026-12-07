import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '@/icons'
import { Card } from '@/kit'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Empty, EmptyLine, ErrorState, LoadingState, Screen, SearchField, Small } from '@/ui'

// Your recipe collection. Searching matches titles and ingredient names only.
export default function Recipes() {
  const p = usePalette()
  const { recipes, status, reload } = useStore()
  const [query, setQuery] = useState('')

  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>

  const q = query.trim().toLowerCase()
  const shown = recipes
    .filter((r) => !q || r.title.toLowerCase().includes(q) || r.ingredients.some((i) => i.name.toLowerCase().includes(q)))
    .sort((a, b) => Number(b.favourite) - Number(a.favourite) || a.title.localeCompare(b.title))

  return (
    <Screen>
      <Action icon="plus" onPress={() => router.push('/life/kitchen/recipe-form' as Href)}>
        Add a recipe
      </Action>

      {recipes.length ? (
        <>
          <SearchField value={query} onChangeText={setQuery} placeholder="Search recipes" />
          {shown.length ? (
            <View style={{ gap: space.m }}>
              {shown.map((r) => (
                <Card
                  key={r.id}
                  label={`${r.title}${r.favourite ? ', favourite' : ''}, ${r.ingredients.length} ingredients`}
                  onPress={() => router.push(`/life/kitchen/recipes/${r.id}` as Href)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink }]}>
                      {r.title}
                    </Text>
                    <Small>
                      {[r.servings ? `Serves ${r.servings}` : '', `${r.ingredients.length} ${r.ingredients.length === 1 ? 'ingredient' : 'ingredients'}`]
                        .filter(Boolean)
                        .join('  ·  ')}
                    </Small>
                  </View>
                  {r.favourite ? <Icon name="star" size={18} color={p.accent} /> : null}
                  <Icon name="right" size={18} color={p.muted} />
                </Card>
              ))}
            </View>
          ) : (
            <EmptyLine>{`No recipes match “${query.trim()}”.`}</EmptyLine>
          )}
        </>
      ) : (
        <Empty
          icon="journal"
          title="No recipes yet"
          text="Type in a recipe you cook, with its ingredients. Add where you found it if you like."
        />
      )}
    </Screen>
  )
}
