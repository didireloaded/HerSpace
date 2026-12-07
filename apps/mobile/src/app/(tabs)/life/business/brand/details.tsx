import { Stack } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { goBack } from '@/hooks'
import { isHex, parseBrand, type Brand } from '@/features/brand'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, ErrorState, Field, FormSheet, IconButton, Input, LoadingState, Screen, Small } from '@/ui'

// BIZ-11 brand details form. Colours are hex codes she types, validated as #RRGGBB. Nothing is generated or shared.
export default function BrandDetails() {
  const p = usePalette()
  const { status, reload, profile, updateProfile, notify } = useStore()
  const saved = parseBrand(profile.extras['brand'])
  const [name, setName] = useState(saved.name)
  const [tagline, setTagline] = useState(saved.tagline)
  const [colours, setColours] = useState<string[]>(saved.colours)
  const [fonts, setFonts] = useState(saved.fonts)
  const [voice, setVoice] = useState(saved.voice)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Brand details' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Brand details' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const setAt = (i: number, v: string) => setColours((c) => c.map((x, j) => (j === i ? v : x)))

  return (
    <>
      <Stack.Screen options={{ title: 'Brand details' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          const bad = colours.findIndex((c) => c.trim() && !isHex(c))
          if (bad >= 0) return `Colour ${bad + 1} must be a code like #1A2B3C, or remove it.`
          const next: Brand = {
            name: name.trim(),
            tagline: tagline.trim(),
            colours: colours.filter((c) => c.trim()).map((c) => c.trim().toUpperCase()),
            fonts: fonts.trim(),
            voice: voice.trim(),
          }
          await updateProfile((pr) => ({ ...pr, extras: { ...pr.extras, brand: JSON.stringify(next) } }))
          goBack()
          notify('Brand details saved')
        }}
      >
        <Field label="Brand name" optional>
          <Input value={name} onChangeText={setName} maxLength={80} />
        </Field>
        <Field label="Tagline" optional>
          <Input value={tagline} onChangeText={setTagline} maxLength={120} />
        </Field>

        <View style={{ gap: space.s }}>
          <Text style={[type.small, { color: p.muted }]}>Colours</Text>
          {colours.map((c, i) => {
            const ok = isHex(c)
            return (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
                <View
                  accessibilityLabel={ok ? `Colour ${i + 1} swatch, ${c.trim().toUpperCase()}` : `Colour ${i + 1} swatch, not a valid code yet`}
                  style={{ width: 44, height: 44, borderRadius: radius.media, borderWidth: 1, borderColor: p.line, backgroundColor: ok ? c.trim() : p.fill }}
                />
                <View style={{ flex: 1 }}>
                  <Input
                    value={c}
                    onChangeText={(v) => setAt(i, v)}
                    maxLength={7}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    placeholder="#RRGGBB"
                    accessibilityLabel={`Colour ${i + 1} hex code`}
                  />
                </View>
                <IconButton icon="x" label={`Remove colour ${i + 1}`} onPress={() => setColours((cs) => cs.filter((_, j) => j !== i))} />
              </View>
            )
          })}
          {colours.length < 8 ? (
            <View style={{ alignItems: 'flex-start' }}>
              <Action secondary icon="plus" onPress={() => setColours((cs) => [...cs, '#'])}>
                Add colour
              </Action>
            </View>
          ) : null}
          <Small>Type each colour as a code like #1A2B3C. Up to 8.</Small>
        </View>

        <Field label="Fonts" optional>
          <Input value={fonts} onChangeText={setFonts} maxLength={200} multiline />
        </Field>
        <Field label="Tone of voice" optional>
          <Input value={voice} onChangeText={setVoice} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
