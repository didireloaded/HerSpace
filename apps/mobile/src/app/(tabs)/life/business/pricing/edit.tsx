import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { computePrice, hoursText, parseHours, parsePercent, roundingRule } from '@/features/pricing'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, itemsIn } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Choices, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small } from '@/ui'

// BIZ-14 price calculator. Every number is typed by her; no rate, markup or market price is suggested and tax is not calculated.
export default function PricingEdit() {
  const p = usePalette()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = itemsIn(items, 'biz-price').find((i) => i.id === id)
  const f = existing?.fields ?? {}
  const minorText = (v: string | undefined, cur: CurrencyCode) => (v && /^\d+$/.test(v) ? (Number(v) / 100).toFixed(2) : '')
  const [name, setName] = useState(existing?.name ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [hours, setHours] = useState(f.hoursHundredths && /^\d+$/.test(f.hoursHundredths) ? hoursText(Number(f.hoursHundredths)) : '')
  const [rate, setRate] = useState(minorText(f.rateMinor, currency))
  const [materials, setMaterials] = useState(minorText(f.materialsMinor, currency))
  const [other, setOther] = useState(minorText(f.otherMinor, currency))
  const [markup, setMarkup] = useState(f.markupPercent ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Calculation' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Calculation' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const money = (text: string, emptyIsZero: boolean) => {
    if (!text.trim()) return emptyIsZero ? 0 : null
    const m = parseMoneyInput(text, currency)
    return m && m.amountMinor >= 0 && Number.isSafeInteger(m.amountMinor) ? m.amountMinor : null
  }
  const h = parseHours(hours)
  const r = money(rate, false)
  const mat = money(materials, true)
  const oth = money(other, true)
  const pct = parsePercent(markup)
  const ready = h !== null && r !== null && mat !== null && oth !== null && pct !== null
  const result = ready ? computePrice({ hoursHundredths: h, rateMinor: r, materialsMinor: mat, otherMinor: oth, markupPercent: pct }) : null
  const fmt = (amountMinor: number) => formatMoney({ amountMinor, currency })

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit calculation' : 'New calculation' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the name of the service.'
          if (h === null) return 'Enter the hours as a number with up to two decimals, like 2.5.'
          if (r === null) return 'Enter your hourly rate as a number, like 450.00.'
          if (mat === null || oth === null) return 'Enter costs as numbers, like 120.00, or leave them empty.'
          if (pct === null) return 'Enter the markup as a whole number, like 20, or leave it empty.'
          if (!result || !Number.isSafeInteger(result.totalMinor)) return 'These numbers are too large to calculate.'
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem('biz-price', currency)),
              name: name.trim(),
              currency,
              amountMinor: result.totalMinor,
              fields: {
                ...(existing?.fields ?? {}),
                hoursHundredths: String(h),
                rateMinor: String(r),
                materialsMinor: String(mat),
                otherMinor: String(oth),
                markupPercent: String(pct),
              },
            },
            existing?.id,
          )
          goBack()
          notify('Calculation saved')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('item', existing.id)
            goBack()
            notify('Calculation removed')
          })
        }
        deleteLabel="Remove this calculation?"
      >
        <Field label="Service">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Name of the service" />
        </Field>
        <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
        <Pair>
          <Field label="Hours it takes">
            <Input value={hours} onChangeText={setHours} keyboardType="decimal-pad" maxLength={7} placeholder="0.00" />
          </Field>
          <Field label="Your hourly rate">
            <Input value={rate} onChangeText={setRate} keyboardType="decimal-pad" maxLength={10} placeholder="0.00" />
          </Field>
        </Pair>
        <Pair>
          <Field label="Materials cost" optional>
            <Input value={materials} onChangeText={setMaterials} keyboardType="decimal-pad" maxLength={10} placeholder="0.00" />
          </Field>
          <Field label="Other costs" optional>
            <Input value={other} onChangeText={setOther} keyboardType="decimal-pad" maxLength={10} placeholder="0.00" />
          </Field>
        </Pair>
        <Field label="Markup, percent" optional>
          <Input value={markup} onChangeText={setMarkup} keyboardType="number-pad" maxLength={3} placeholder="0" />
        </Field>

        <View style={{ gap: space.s }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>Breakdown</Text>
          {result ? (
            <>
              <Line label="Labour (hours x rate)" value={fmt(result.labourMinor)} />
              <Line label="Costs" value={fmt(result.costsMinor)} />
              <Line label={`Markup (${pct}% of labour and costs)`} value={fmt(result.markupMinor)} />
              <Line label="Total" value={fmt(result.totalMinor)} strong />
            </>
          ) : (
            <Small>Enter the hours and your hourly rate to see the breakdown.</Small>
          )}
          <Small>{roundingRule} Tax is not included. This is arithmetic on your own numbers, not advice.</Small>
        </View>
      </FormSheet>
    </>
  )
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const p = usePalette()
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.m }}>
      <Text style={[strong ? type.rowTitle : type.body, { color: p.ink, flexShrink: 1 }]}>{label}</Text>
      <Text style={[strong ? type.rowTitle : type.body, { color: p.ink, fontVariant: ['tabular-nums'] }]}>{value}</Text>
    </View>
  )
}
