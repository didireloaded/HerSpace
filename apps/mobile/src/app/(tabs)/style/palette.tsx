import { Stack } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, EmptyLine, ErrorState, Field, Input, LoadingState, PrivacyNote, Screen, SectionHead, Small } from '@/ui'

// STYLE-01 Personal colour palette: colours she picks as loved or avoided, plus notes. Saved on this device only.
// It does not read skin, hair, body or photos, name a "season", or suggest any colour.

// The wardrobe has no fixed colour list (a garment's colour is free text), so this set is the swatch list.
// Garments are counted by an exact, case-insensitive match on the colour name she typed.
const swatches: { name: string; hex: string }[] = [
  { name: 'Black', hex: '#1C1C1E' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Cream', hex: '#F3EAD3' },
  { name: 'Beige', hex: '#D9C3A0' },
  { name: 'Brown', hex: '#7A5230' },
  { name: 'Grey', hex: '#8E8E93' },
  { name: 'Navy', hex: '#1F2F5C' },
  { name: 'Blue', hex: '#3A6FD8' },
  { name: 'Green', hex: '#3E8A52' },
  { name: 'Olive', hex: '#6F7338' },
  { name: 'Yellow', hex: '#F2CB3C' },
  { name: 'Orange', hex: '#EB8A2F' },
  { name: 'Red', hex: '#C9302C' },
  { name: 'Pink', hex: '#EE9DB8' },
  { name: 'Burgundy', hex: '#6D1F3A' },
  { name: 'Purple', hex: '#7A4FB5' },
]

type Saved = { love: string[]; avoid: string[]; notes: string }

const known = new Set(swatches.map((s) => s.name))

function names(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v): v is string => typeof v === 'string' && known.has(v))
}

function parse(text: string | undefined): Saved {
  const empty: Saved = { love: [], avoid: [], notes: '' }
  if (!text) return empty
  try {
    const raw: unknown = JSON.parse(text)
    if (typeof raw !== 'object' || raw === null) return empty
    const o = raw as Record<string, unknown>
    const love = names(o.love)
    return {
      love,
      avoid: names(o.avoid).filter((n) => !love.includes(n)),
      notes: typeof o.notes === 'string' ? o.notes : '',
    }
  } catch {
    return empty
  }
}

export default function ColourPalette() {
  const p = usePalette()
  const { status, reload, profile, updateProfile, garments, notify } = useStore()
  const [draft, setDraft] = useState<Saved | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Colour palette' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Colour palette' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const state = draft ?? parse(profile.extras['palette'])
  const owned = (name: string) => garments.filter((g) => g.color.trim().toLowerCase() === name.toLowerCase()).length

  const toggle = (list: 'love' | 'avoid', name: string) => {
    const other = list === 'love' ? 'avoid' : 'love'
    const has = state[list].includes(name)
    setDraft({
      ...state,
      [list]: has ? state[list].filter((n) => n !== name) : [...state[list], name],
      [other]: state[other].filter((n) => n !== name),
    })
  }

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const value = JSON.stringify({ love: state.love, avoid: state.avoid, notes: state.notes.trim() })
      await updateProfile((cur) => ({ ...cur, extras: { ...cur.extras, palette: value } }))
      setDraft(null)
      notify('Palette saved')
    } catch {
      setError('Could not save. Try again.')
    } finally {
      setSaving(false)
    }
  }

  const grid = (list: 'love' | 'avoid') => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
      {swatches.map((s) => {
        const on = state[list].includes(s.name)
        const count = list === 'love' && on ? owned(s.name) : null
        return (
          <Pressable
            key={s.name}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${s.name}${count !== null ? `, ${count} in your wardrobe` : ''}`}
            onPress={() => toggle(list, s.name)}
            style={{
              width: '31%',
              flexGrow: 1,
              minHeight: 76,
              padding: space.s,
              borderRadius: radius.compact,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              backgroundColor: on ? p.sage : p.surface,
              borderWidth: on ? 2 : 1,
              borderColor: on ? p.accent : p.line,
            }}
          >
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: s.hex, borderWidth: 1, borderColor: p.line, alignItems: 'center', justifyContent: 'center' }}>
              {on ? (
                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: p.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="check" size={12} color={p.onAccent} strokeWidth={2.6} />
                </View>
              ) : null}
            </View>
            <Text numberOfLines={1} style={[type.small, { color: p.ink, fontWeight: on ? '600' : '400' }]}>
              {s.name}
            </Text>
            {count !== null ? <Text style={[type.small, { color: p.muted }]}>{`${count} owned`}</Text> : null}
          </Pressable>
        )
      })}
    </View>
  )

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Colour palette' }} />
      <Small>You choose every colour here. Nothing is suggested or worked out for you, and nothing leaves this device.</Small>

      <SectionHead title="Colours I love" />
      {grid('love')}
      {state.love.length === 0 ? <EmptyLine>No loved colours chosen yet. Tap a swatch to add it.</EmptyLine> : null}
      <Small>Owned counts use garments whose colour field matches the name exactly.</Small>

      <SectionHead title="Colours I avoid" />
      {grid('avoid')}
      {state.avoid.length === 0 ? <EmptyLine>No avoided colours chosen yet.</EmptyLine> : null}
      <Small>A colour can only be in one list. Choosing it here moves it out of the other.</Small>

      <Field label="Notes" optional>
        <Input
          value={state.notes}
          onChangeText={(notes) => setDraft({ ...state, notes })}
          multiline
          maxLength={500}
          placeholder="Anything about how you like to wear colour"
        />
      </Field>
      <PrivacyNote>Saved with your profile on this device.</PrivacyNote>
      {error ? <Text style={[type.small, { color: p.danger }]}>{error}</Text> : null}
      <Action pending={saving} disabled={!draft} onPress={save}>
        Save palette
      </Action>
    </Screen>
  )
}
