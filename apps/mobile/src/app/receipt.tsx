import { formatMoney, isDayKey, parseMoneyInput, parseReceiptText, type CurrencyCode } from '@her-space/domain'
import { randomUUID } from 'expo-crypto'
import { Stack } from 'expo-router'
import { useRef, useState } from 'react'
import { Text, View } from 'react-native'
import { CaptureUnavailable, recognizeReceiptText } from '@/capture-native'
import { goBack } from '@/hooks'
import { Card } from '@/kit'
import { deniedText, keepFile, pickImage } from '@/media'
import { currencies, todayKey } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Body, Choices, DateField, Field, FormSheet, Input, Notice, Pair, Photo, PrivacyNote, Screen, Small } from '@/ui'

type Phase = 'pick' | 'reading' | 'form' | 'error'
type Check = 'merchant' | 'date' | 'total'
type Note = 'empty' | 'unsupported' | 'denied' | null

// Scan receipt. The photo is read on this phone, the parser fills what it can, and nothing is
// written until Save. Fields it could not read stay empty and say "check this".
export default function ReceiptSheet() {
  const p = usePalette()
  const { save, notify } = useStore()
  const [phase, setPhase] = useState<Phase>('pick')
  const [note, setNote] = useState<Note>(null)
  const [photo, setPhoto] = useState('')
  const [merchant, setMerchant] = useState('')
  const [item, setItem] = useState('')
  const [date, setDate] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<CurrencyCode>('NAD')
  const [checks, setChecks] = useState<Check[]>([])
  // Typed values win over a retry, so a second read never overwrites what the user entered.
  const typed = useRef({ merchant: false, date: false, amount: false })
  const clearCheck = (field: Check) => setChecks((c) => c.filter((x) => x !== field))
  const parsed = amount.trim() ? parseMoneyInput(amount, currency) : null

  async function choose(source: 'camera' | 'library') {
    const result = await pickImage(source)
    if (result.state === 'cancelled') return
    if (result.state === 'denied') {
      setNote('denied')
      return
    }
    setNote(null)
    setPhoto(result.uri)
    await read(result.uri)
  }

  async function read(uri: string) {
    setPhase('reading')
    try {
      const lines = await recognizeReceiptText(uri)
      if (lines.length === 0) {
        setNote('empty')
        setChecks(['merchant', 'date', 'total'])
        setPhase('form')
        return
      }
      const today = todayKey()
      if (!isDayKey(today)) throw new Error('Bad day key')
      const draft = parseReceiptText(lines, today, currency)
      if (!typed.current.merchant && draft.merchant) setMerchant(draft.merchant)
      if (!typed.current.date && draft.date) setDate(draft.date)
      if (!typed.current.amount && draft.total) {
        setAmount(minorText(draft.total.amountMinor))
        setCurrency(draft.total.currency)
      }
      setChecks(draft.flags)
      setNote(null)
      setPhase('form')
    } catch (cause) {
      if (cause instanceof CaptureUnavailable) {
        setNote('unsupported')
        setChecks(['merchant', 'date', 'total'])
        setPhase('form')
      } else {
        setPhase('error')
      }
    }
  }

  function manual() {
    setNote(null)
    setPhase('form')
  }

  const header = <Stack.Screen options={{ title: 'Scan receipt' }} />

  const photoCard = photo ? (
    <Card style={{ flexDirection: 'row', gap: space.m, alignItems: 'center' }}>
      <View style={{ width: 96, height: 128, borderRadius: radius.control, overflow: 'hidden' }}>
        <Photo uri={photo} label="Your receipt photo" />
      </View>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text style={[type.label, { color: p.ink }]}>
          {phase === 'reading' ? 'Reading your receipt…' : 'Your receipt'}
        </Text>
        <Small>Read on this phone. The photo is kept with the purchase only if you save.</Small>
      </View>
    </Card>
  ) : null

  if (phase === 'pick')
    return (
      <Screen>
        {header}
        <Body muted>Take a photo of a receipt. Her Space reads it on this phone and fills in what it can. You check it before anything is saved.</Body>
        {note === 'denied' ? (
          <Notice title="Photo access is off">{deniedText('library')}</Notice>
        ) : null}
        <Action icon="camera" onPress={() => void choose('camera')}>
          Take a photo
        </Action>
        <Action icon="image" secondary onPress={() => void choose('library')}>
          Choose from library
        </Action>
        <Action secondary onPress={manual}>
          Enter it yourself
        </Action>
        <PrivacyNote>Receipt photos aren’t uploaded.</PrivacyNote>
      </Screen>
    )

  if (phase === 'reading')
    return (
      <Screen>
        {header}
        {photoCard}
      </Screen>
    )

  if (phase === 'error')
    return (
      <Screen>
        {header}
        {photoCard}
        <Notice title="Couldn’t read this photo">Your photo and anything you typed are still here. Try reading it again.</Notice>
        <Action onPress={() => void read(photo)}>Try again</Action>
        <Action secondary onPress={manual}>
          Enter it yourself
        </Action>
        <Action secondary onPress={goBack}>
          Cancel
        </Action>
      </Screen>
    )

  return (
    <>
      {header}
      <FormSheet
        submit="Save purchase"
        onSubmit={async () => {
          if (!parsed || parsed.amountMinor <= 0) return 'Enter the total as a number, like 499.00, before saving.'
          if (!date) return 'Add the purchase date before saving.'
          const name = item.trim() || merchant.trim()
          if (!name) return 'Enter what you bought, or the shop name.'
          const kept = photo ? keepFile(photo, randomUUID(), 'docs') : undefined
          await save('purchase', {
            item: name,
            merchant: merchant.trim(),
            date,
            amountMinor: parsed.amountMinor,
            currency,
            scope: 'personal',
            source: 'receipt',
            returnBy: '',
            warrantyUntil: '',
            notes: '',
            ...(kept ? { receipt: kept } : {}),
          })
          goBack()
          notify('Purchase saved from your receipt')
        }}
        extra={
          <Action secondary onPress={goBack}>
            Cancel
          </Action>
        }
      >
        {photoCard}
        {note === 'empty' ? (
          <Notice title="Nothing readable">Nothing readable in this photo. Enter it yourself or try a closer photo.</Notice>
        ) : null}
        {note === 'unsupported' ? (
          <Notice title="Reading isn’t available here">This build can’t read receipt photos. Fill in the purchase yourself.</Notice>
        ) : null}
        {photo && note !== null ? (
          <View style={{ alignItems: 'flex-start' }}>
            <Action secondary onPress={() => void read(photo)} style={{ alignSelf: 'flex-start' }}>
              Read again
            </Action>
          </View>
        ) : null}
        <Field label="Shop">
          <Input
            value={merchant}
            onChangeText={(v) => {
              typed.current.merchant = true
              setMerchant(v)
              if (v.trim()) clearCheck('merchant')
            }}
            maxLength={120}
            placeholder="Shop name"
          />
          <CheckLine show={checks.includes('merchant')} text="Check this: the shop name wasn’t clear." />
        </Field>
        <Field label="What you bought" optional>
          <Input value={item} onChangeText={setItem} maxLength={120} placeholder={merchant.trim() || 'Linen shirt'} />
        </Field>
        <Pair>
          <Field label="Total">
            <Input
              value={amount}
              onChangeText={(v) => {
                typed.current.amount = true
                setAmount(v)
                if (v.trim()) clearCheck('total')
              }}
              keyboardType="decimal-pad"
              placeholder="0.00"
              maxLength={14}
            />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        <CheckLine show={checks.includes('total')} text="Check this: the total wasn’t clear." />
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <View style={{ gap: 6 }}>
          <DateField
            label="Purchase date"
            value={date}
            onChange={(v) => {
              typed.current.date = true
              setDate(v)
              if (v) clearCheck('date')
            }}
          />
          <CheckLine show={checks.includes('date')} text="Check this: the date wasn’t clear." />
        </View>
      </FormSheet>
    </>
  )
}

function CheckLine({ show, text }: { show: boolean; text: string }) {
  const p = usePalette()
  if (!show) return null
  return <Text style={[type.small, { color: p.accent }]}>{text}</Text>
}

// Minor units to an input string without floating point, e.g. 1250 becomes "12.50".
function minorText(minor: number) {
  const digits = String(Math.abs(minor)).padStart(3, '0')
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`
}
