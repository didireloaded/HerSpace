import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { Linking, Pressable, Text, View } from 'react-native'
import { Card } from '@/kit'
import { amountText, isHttpsUrl } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Body, EmptyLine, ErrorState, ListGroup, LoadingState, NotFoundState, Row, Screen, Small } from '@/ui'
import { goBack } from '@/hooks'

// One recipe as you entered it. Sources are shown as you typed them; nothing is fetched or copied in.
export default function RecipeDetail() {
  const p = usePalette()
  const params = useLocalSearchParams<{ id?: string }>()
  const { recipes, status, reload } = useStore()

  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>

  const recipe = recipes.find((r) => r.id === params.id)
  if (!recipe)
    return (
      <Screen>
        <NotFoundState what="recipe" onBack={goBack} />
      </Screen>
    )

  const id = recipe.id
  const hasLink = isHttpsUrl(recipe.sourceLink)

  return (
    <Screen>
      <Stack.Screen options={{ title: recipe.title }} />
      {recipe.servings || recipe.sourceName || recipe.sourceLink ? (
        <View style={{ gap: space.xs }}>
          {recipe.servings ? <Body>{`Serves ${recipe.servings}`}</Body> : null}
          {recipe.sourceName || hasLink ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' }}>
              <Small>{recipe.sourceName ? `From ${recipe.sourceName}` : 'Source link'}</Small>
              {hasLink ? (
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`Open the source page for ${recipe.title}`}
                  onPress={() => void Linking.openURL(recipe.sourceLink)}
                  hitSlop={8}
                  style={{ minHeight: 44, justifyContent: 'center' }}
                >
                  <Text style={{ color: p.accent, fontSize: 15, fontWeight: '600' }}>Open the page</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: space.s }}>
        <Text accessibilityRole="header" style={[type.section, { color: p.ink }]}>
          Ingredients
        </Text>
        {recipe.ingredients.length ? (
          <ListGroup>
            {recipe.ingredients.map((item) => (
              <Row key={item.id} title={item.name} right={<Text style={{ color: p.muted, fontSize: 15, fontVariant: ['tabular-nums'] }}>{amountText(item.quantity, item.unit)}</Text>} />
            ))}
          </ListGroup>
        ) : (
          <EmptyLine>No ingredients yet. Edit the recipe to add them.</EmptyLine>
        )}
      </View>

      <View style={{ gap: space.s }}>
        <Text accessibilityRole="header" style={[type.section, { color: p.ink }]}>
          Method
        </Text>
        <Card>
          {recipe.method ? <Body>{recipe.method}</Body> : <Small>No method saved. Write your own steps when you edit.</Small>}
        </Card>
      </View>

      {recipe.notes ? (
        <View style={{ gap: space.s }}>
          <Text accessibilityRole="header" style={[type.section, { color: p.ink }]}>
            Notes
          </Text>
          <Card>
            <Body>{recipe.notes}</Body>
          </Card>
        </View>
      ) : null}

      <View style={{ gap: space.m }}>
        <Action
          icon="bag"
          disabled={!recipe.ingredients.length}
          onPress={() => router.push(`/life/kitchen/grocery-draft?recipeId=${id}` as Href)}
        >
          Add to grocery list
        </Action>
        <Action secondary icon="calendar" onPress={() => router.push('/life/kitchen/planner' as Href)}>
          Plan a meal
        </Action>
        <Action secondary icon="edit" onPress={() => router.push(`/life/kitchen/recipe-form?id=${id}` as Href)}>
          Edit recipe
        </Action>
      </View>
    </Screen>
  )
}
