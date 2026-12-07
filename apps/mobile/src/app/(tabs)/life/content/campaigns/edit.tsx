import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { campaignCollection, deliverableCollection, stageLabels, stageOf, stages, type Stage } from '@/features/campaigns'
import { goBack, stripMeta } from '@/hooks'
import { blankItem, currencies, isDateKey, itemsIn, todayKey } from '@/model'
import { cancelReminder } from '@/reminders'
import { useStore } from '@/store'
import { Choices, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Pair, Screen, Small, SwitchField } from '@/ui'

// CONTENT-06, CONTENT-10 Collaboration editor. The fee, dates and payment state are what you type. Nothing is sent, invoiced or requested.
export default function CampaignForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { items, status, reload, save, remove, notify } = useStore()
  const existing = items.find((i) => i.id === id && i.collection === campaignCollection)
  const [name, setName] = useState(existing?.name ?? '')
  const [stage, setStage] = useState<Stage>(existing ? stageOf(existing) : 'pitched')
  const [contact, setContact] = useState(existing?.fields.contact ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [fee, setFee] = useState(existing?.amountMinor != null ? (existing.amountMinor / 100).toFixed(2) : '')
  const [until, setUntil] = useState(existing?.until ?? '')
  const [received, setReceived] = useState(existing?.done ?? false)
  const [paidOn, setPaidOn] = useState(existing?.fields.paidOn ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')

  const title = existing ? 'Edit collaboration' : 'New collaboration'
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = fee.trim() ? parseMoneyInput(fee, currency) : null

  return (
    <>
      <Stack.Screen options={{ title }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter the brand name.'
          if (fee.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the fee as a number, like 5000.00, or leave it empty.'
          if (until && !isDateKey(until)) return 'Pick a valid payment date or clear it.'
          if (received && paidOn && !isDateKey(paidOn)) return 'Pick a valid date received or clear it.'
          await save(
            'item',
            {
              ...(existing ? stripMeta(existing) : blankItem(campaignCollection, currency)),
              name: name.trim(),
              status: stage,
              amountMinor: parsed ? parsed.amountMinor : null,
              currency,
              until,
              done: received,
              notes: notes.trim(),
              fields: { ...(existing?.fields ?? {}), contact: contact.trim(), paidOn: received ? paidOn || todayKey() : '' },
            },
            existing?.id,
          )
          goBack()
          notify('Collaboration saved')
        }}
        onDelete={
          existing &&
          (async () => {
            for (const d of itemsIn(items, deliverableCollection).filter((i) => i.refId === existing.id)) {
              await cancelReminder(d.id)
              await remove('item', d.id)
            }
            await remove('item', existing.id)
            router.dismissTo('/life/content/campaigns' as Href)
            notify('Collaboration and its deliverables removed')
          })
        }
        deleteLabel="Remove this collaboration and its deliverables?"
      >
        <Small>Records only what you type. Nothing is sent to the brand, and no invoice is made or payment requested.</Small>
        <Field label="Brand">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} />
        </Field>
        <Choices label="Stage" options={stages} labels={stageLabels} value={stage} onChange={setStage} />
        <Field label="Contact name" optional>
          <Input value={contact} onChangeText={setContact} maxLength={80} />
        </Field>
        <Pair>
          <Field label="Agreed fee" optional>
            <Input value={fee} onChangeText={setFee} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
        <DateField label="Payment due date" value={until} onChange={setUntil} optional />
        <SwitchField
          label="Payment received"
          value={received}
          onChange={(v) => {
            setReceived(v)
            if (v && !paidOn) setPaidOn(todayKey())
          }}
          detail="Only you can mark this"
        />
        {received ? <DateField label="Date received" value={paidOn} onChange={setPaidOn} optional /> : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}
