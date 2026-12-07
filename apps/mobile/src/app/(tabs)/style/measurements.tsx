import { Stack } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { longDate, todayKey } from '@/model'
import { useStore } from '@/store'
import { Action, Choices, ErrorState, Field, FormSheet, Input, LoadingState, Notice, Pair, PrivacyNote, Screen, Small } from '@/ui'

// STYLE-05 personal clothing measurements: typed by her, for tailoring and shopping reference only.
// It does not compare to charts, suggest sizes, track history or show these values on any other screen.
type Unit = 'cm' | 'in'
type Saved = { unit: Unit; values: Record<string, string>; sizes: Record<string, string>; updatedOn: string; notes: string }

const KEY = 'measurements'
const measures = [
  ['bust', 'Bust'],
  ['waist', 'Waist'],
  ['hips', 'Hips'],
  ['inseam', 'Inseam'],
  ['shoulder', 'Shoulder width'],
  ['sleeve', 'Sleeve length'],
  ['height', 'Height'],
] as const
const sizeFields = [
  ['tops', 'Tops', 'M or 10'],
  ['bottoms', 'Bottoms', '30 or 12'],
  ['dresses', 'Dresses', 'S or 8'],
  ['shoes', 'Shoes', 'UK 5'],
  ['bra', 'Bra', '34B'],
  ['ring', 'Ring', 'L or 6'],
] as const

const unitLabels = { cm: 'Centimetres', in: 'Inches' } as const

function strings(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (typeof v === 'string') out[k] = v
  }
  return out
}

function parseSaved(text: string | undefined): Saved {
  const blank: Saved = { unit: 'cm', values: {}, sizes: {}, updatedOn: '', notes: '' }
  if (!text) return blank
  try {
    const raw: unknown = JSON.parse(text)
    if (!raw || typeof raw !== 'object') return blank
    const r = raw as Record<string, unknown>
    return {
      unit: r.unit === 'in' ? 'in' : 'cm',
      values: strings(r.values),
      sizes: strings(r.sizes),
      updatedOn: typeof r.updatedOn === 'string' ? r.updatedOn : '',
      notes: typeof r.notes === 'string' ? r.notes : '',
    }
  } catch {
    return blank
  }
}

function toNumber(text: string) {
  return Number(text.trim().replace(',', '.'))
}

function convert(text: string, to: Unit) {
  if (!text.trim()) return ''
  const n = toNumber(text)
  if (!Number.isFinite(n) || n <= 0) return text
  const out = Math.round((to === 'in' ? n / 2.54 : n * 2.54) * 10) / 10
  return String(out)
}

export default function Measurements() {
  const { status, reload, profile, updateProfile, notify } = useStore()
  const saved = parseSaved(profile.extras[KEY])
  const [unit, setUnit] = useState<Unit>(saved.unit)
  const [values, setValues] = useState(saved.values)
  const [sizes, setSizes] = useState(saved.sizes)
  const [notes, setNotes] = useState(saved.notes)
  const [pending, setPending] = useState<Unit | null>(null)

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Measurements' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Measurements' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const hasNumbers = measures.some(([k]) => (values[k] ?? '').trim())

  function pickUnit(next: Unit) {
    if (next === unit) {
      setPending(null)
      return
    }
    if (!hasNumbers) {
      setUnit(next)
      setPending(null)
      return
    }
    setPending(next)
  }

  function confirmUnit() {
    if (!pending) return
    const next: Record<string, string> = {}
    for (const [k] of measures) next[k] = convert(values[k] ?? '', pending)
    setValues(next)
    setUnit(pending)
    setPending(null)
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Measurements' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          const cleanValues: Record<string, string> = {}
          for (const [k, label] of measures) {
            const text = (values[k] ?? '').trim()
            if (!text) continue
            const n = toNumber(text)
            if (!Number.isFinite(n) || n <= 0) return `${label} needs a number above zero, or leave it empty.`
            cleanValues[k] = String(n)
          }
          const cleanSizes: Record<string, string> = {}
          for (const [k] of sizeFields) {
            const text = (sizes[k] ?? '').trim()
            if (text) cleanSizes[k] = text
          }
          const next: Saved = { unit, values: cleanValues, sizes: cleanSizes, updatedOn: todayKey(), notes: notes.trim() }
          await updateProfile((p) => ({ ...p, extras: { ...p.extras, [KEY]: JSON.stringify(next) } }))
          goBack()
          notify('Measurements saved')
        }}
      >
        <View style={{ gap: 6 }}>
          <PrivacyNote>Private to this device. Only for tailoring and shopping reference. Nothing here is shown on other screens or sent anywhere.</PrivacyNote>
          <Small>{saved.updatedOn ? `Last updated ${longDate(saved.updatedOn)}` : 'Not saved yet.'}</Small>
        </View>

        <Choices
          label="Unit"
          options={['cm', 'in'] as const}
          labels={unitLabels}
          value={pending ?? unit}
          onChange={pickUnit}
        />
        {pending ? (
          <Notice icon="alert" title={`Convert your numbers to ${unitLabels[pending].toLowerCase()}?`}>
            {`Every number you entered will be converted exactly (1 in = 2.54 cm) and rounded to one decimal place.`}
          </Notice>
        ) : null}
        {pending ? (
          <Pair>
            <View style={{ flex: 1 }}>
              <Action onPress={confirmUnit}>Convert</Action>
            </View>
            <View style={{ flex: 1 }}>
              <Action secondary onPress={() => setPending(null)}>
                Cancel
              </Action>
            </View>
          </Pair>
        ) : null}

        {measures.map(([k, label]) => (
          <Field key={k} label={`${label} (${unit})`} optional>
            <Input
              value={values[k] ?? ''}
              onChangeText={(t) => setValues((v) => ({ ...v, [k]: t }))}
              keyboardType="decimal-pad"
              maxLength={6}
              editable={!pending}
              accessibilityLabel={`${label} in ${unitLabels[unit].toLowerCase()}`}
            />
          </Field>
        ))}

        {sizeFields.map(([k, label, hint]) => (
          <Field key={k} label={`${label} size you usually buy`} optional>
            <Input
              value={sizes[k] ?? ''}
              onChangeText={(t) => setSizes((s) => ({ ...s, [k]: t }))}
              maxLength={20}
              placeholder={hint}
            />
          </Field>
        ))}

        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline placeholder="Which shop cuts small, tailor details" />
        </Field>
      </FormSheet>
    </>
  )
}
