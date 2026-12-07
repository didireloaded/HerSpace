import { Stack } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { goBack } from '@/hooks'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, Field, FormSheet, Input, LoadingState, MultiChoices, Notice, Screen } from '@/ui'

// FOOD-09: your own list of how you eat and foods you avoid, kept on this device for your reference.
// It does not check recipes or products against the list and does not filter anything.
const ways = [
  'Vegetarian',
  'Vegan',
  'Pescatarian',
  'Halal',
  'Kosher',
  'Gluten free',
  'Dairy free',
  'Low sugar',
  'No pork',
  'No alcohol',
] as const
type Way = (typeof ways)[number]

type Diet = { eats: Way[]; avoids: string[]; notes: string }

function readDiet(raw: string | undefined): Diet {
  const empty: Diet = { eats: [], avoids: [], notes: '' }
  if (!raw) return empty
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return empty
    const v = parsed as Record<string, unknown>
    const strings = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : [])
    return {
      eats: strings(v.eats).filter((s): s is Way => (ways as readonly string[]).includes(s)),
      avoids: strings(v.avoids)
        .map((s) => s.trim())
        .filter(Boolean),
      notes: typeof v.notes === 'string' ? v.notes : '',
    }
  } catch {
    return empty
  }
}

export default function DietProfile() {
  const { status, reload, profile } = useStore()
  if (status.state === 'loading') return <Screen><LoadingState rows={3} /></Screen>
  if (status.state === 'error') return <Screen><ErrorState message={status.message} onRetry={reload} /></Screen>
  return <DietForm start={readDiet(profile.extras['diet'])} />
}

function DietForm({ start }: { start: Diet }) {
  const p = usePalette()
  const { updateProfile, notify } = useStore()
  const [eats, setEats] = useState<Way[]>(start.eats)
  const [avoids, setAvoids] = useState<string[]>(start.avoids)
  const [draft, setDraft] = useState('')
  const [notes, setNotes] = useState(start.notes)
  const [tagError, setTagError] = useState('')

  function addTag() {
    const label = draft.trim()
    if (!label) return
    if (avoids.some((a) => a.toLowerCase() === label.toLowerCase())) {
      setTagError(`${label} is already on the list.`)
      return
    }
    setAvoids([...avoids, label])
    setDraft('')
    setTagError('')
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Eating preferences' }} />
      <FormSheet
        submit="Save preferences"
        onSubmit={async () => {
          const pending = draft.trim()
          const list =
            pending && !avoids.some((a) => a.toLowerCase() === pending.toLowerCase()) ? [...avoids, pending] : avoids
          const value = JSON.stringify({ eats, avoids: list, notes: notes.trim() })
          await updateProfile((current) => ({ ...current, extras: { ...current.extras, diet: value } }))
          goBack()
          notify('Preferences saved')
        }}
      >
        <Notice title="For your reference only">
          This list is a note to yourself. The app does not check recipes or products against it and cannot tell you
          whether a food is free of an allergen. Always read the label.
        </Notice>
        <MultiChoices label="How I eat" options={ways} value={eats} onChange={setEats} optional />
        <View style={{ gap: space.s }}>
          <Field label="Foods I avoid" optional>
            <Input
              value={draft}
              onChangeText={(t) => {
                setDraft(t)
                setTagError('')
              }}
              onSubmitEditing={addTag}
              returnKeyType="done"
              placeholder="Coriander"
              maxLength={40}
              accessibilityLabel="Food to add to your avoid list"
            />
          </Field>
          <Action secondary onPress={addTag} disabled={!draft.trim()}>
            Add to list
          </Action>
          {tagError ? <Text style={[type.small, { color: p.danger }]}>{tagError}</Text> : null}
          {avoids.length === 0 ? (
            <Text style={[type.small, { color: p.muted }]}>Nothing added yet. Type a food above and add it.</Text>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {avoids.map((food) => (
                <Pressable
                  key={food}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${food} from the list`}
                  onPress={() => setAvoids(avoids.filter((a) => a !== food))}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: space.m,
                    borderRadius: 22,
                    borderWidth: 1,
                    borderColor: p.line,
                    backgroundColor: p.surface,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.s,
                  }}
                >
                  <Text style={[type.small, { color: p.ink, fontWeight: '600' }]}>{food}</Text>
                  <Text style={[type.small, { color: p.muted }]}>Remove</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} multiline maxLength={400} placeholder="Anything else to remember" />
        </Field>
      </FormSheet>
    </>
  )
}
