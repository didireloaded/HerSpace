import { formatMoney, parseMoneyInput, type CurrencyCode } from '@her-space/domain'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import {
  billingCycles,
  billingLabels,
  currencies,
  daysBetween,
  isDateKey,
  longDate,
  nextBillingDate,
  readDate,
  renewalLeadLabels,
  renewalLeads,
  reminderDay,
  subscriptionStatuses,
  todayKey,
  type BillingCycle,
  type Profile,
  type RenewalLead,
  type SubscriptionStatus,
} from '@/model'
import { ReminderHint } from '@/reminder-hint'
import { cancelReminder, syncReminder } from '@/reminders'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, Choices, DateField, Field, FormError, FormSheet, Input, LoadingState, Pair, Screen, Small, SwitchField, ErrorState } from '@/ui'

const statusLabels: Record<SubscriptionStatus, string> = { active: 'Active', cancelled: 'Stopped' }

// LIFE-11 Subscription record. Entered by hand. The app never subscribes, pays or cancels for you.
export default function SubscriptionForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { subscriptions, status, reload, save, remove, notify, profile } = useStore()
  const existing = subscriptions.find((s) => s.id === id)
  const [name, setName] = useState(existing?.name ?? '')
  const [provider, setProvider] = useState(existing?.provider ?? '')
  const [currency, setCurrency] = useState<CurrencyCode>(existing?.currency ?? 'NAD')
  const [amount, setAmount] = useState(existing?.amount != null ? (existing.amount / 100).toFixed(2) : '')
  const [cycle, setCycle] = useState<BillingCycle>(existing?.cycle ?? 'monthly')
  const [nextRenewal, setNextRenewal] = useState(existing?.nextRenewal ?? '')
  const [remind, setRemind] = useState(existing ? existing.remindDays !== null : true)
  const [lead, setLead] = useState<RenewalLead>(existing?.remindDays ?? 7)
  const [subStatus, setSubStatus] = useState<SubscriptionStatus>(existing?.status ?? 'active')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [actionError, setActionError] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: existing ? 'Edit subscription' : 'New subscription' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Subscription' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  const parsed = amount.trim() ? parseMoneyInput(amount, currency) : null
  const canRenewNow = !!existing && existing.status === 'active' && isDateKey(existing.nextRenewal) && daysBetween(todayKey(), existing.nextRenewal) <= 0

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Edit subscription' : 'New subscription' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!name.trim()) return 'Enter a name.'
          if (amount.trim() && (!parsed || parsed.amountMinor < 0)) return 'Enter the amount as a number, like 99.00, or leave it empty.'
          if (!isDateKey(nextRenewal)) return 'Enter the next renewal date.'
          const remindDays = remind ? lead : null
          const item = await save(
            'subscription',
            {
              name: name.trim(),
              provider: provider.trim(),
              amount: parsed ? parsed.amountMinor : null,
              currency,
              cycle,
              nextRenewal,
              remindDays,
              status: subStatus,
              notes: notes.trim(),
            },
            existing?.id,
          )
          const scheduled = await scheduleRenewal(item.id, item.name, nextRenewal, subStatus === 'active' ? remindDays : null, profile.alerts)
          goBack()
          notify(
            remindDays === null || subStatus !== 'active'
              ? 'Subscription saved'
              : scheduled
                ? 'Subscription saved with a reminder'
                : 'Subscription saved without a reminder',
          )
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('subscription', existing.id)
            goBack()
            notify('Subscription removed')
          })
        }
        deleteLabel="Remove this subscription?"
        extra={
          existing ? (
            <View style={{ gap: space.s }}>
              <FormError message={actionError} />
              {canRenewNow ? (
                <Action
                  secondary
                  icon="check"
                  onPress={() => {
                    setActionError('')
                    const moved = nextBillingDate(existing.nextRenewal, existing.cycle)
                    void save('subscription', { ...stripMeta(existing), nextRenewal: moved }, existing.id)
                      .then(async (item) => {
                        await scheduleRenewal(item.id, item.name, moved, item.status === 'active' ? item.remindDays : null, profile.alerts)
                        goBack()
                        notify(`Renewal date moved to ${longDate(moved)}`)
                      })
                      .catch((cause) => setActionError(errorText(cause)))
                  }}
                >
                  Mark as renewed
                </Action>
              ) : null}
            </View>
          ) : null
        }
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={80} autoFocus={!existing} placeholder="Music streaming" />
        </Field>
        <Field label="Provider" optional>
          <Input value={provider} onChangeText={setProvider} maxLength={80} placeholder="Company name" />
        </Field>
        <Pair>
          <Field label="Amount per period" optional>
            <Input value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" maxLength={12} />
          </Field>
          <View style={{ flex: 1 }}>
            <Choices label="Currency" options={currencies} value={currency} onChange={setCurrency} />
          </View>
        </Pair>
        {parsed ? <Small>{`${formatMoney(parsed)} each period`}</Small> : null}
        <Choices label="Billed" options={billingCycles} labels={billingLabels} value={cycle} onChange={setCycle} />
        <DateField label="Next renewal date" value={nextRenewal} onChange={setNextRenewal} />
        <SwitchField label="Remind me" value={remind} onChange={setRemind} detail="A notification on this phone" />
        {remind ? (
          <Field label="When to remind">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {renewalLeads.map((days) => (
                <Chip key={days} label={renewalLeadLabels[days]} selected={lead === days} onPress={() => setLead(days)} />
              ))}
            </View>
          </Field>
        ) : null}
        {remind ? <ReminderHint category="tasks" /> : null}
        <Choices label="Status" options={subscriptionStatuses} labels={statusLabels} value={subStatus} onChange={setSubStatus} />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
      </FormSheet>
    </>
  )
}

// One local notification at 09:00 on the reminder day. Nothing is sent to a server.
async function scheduleRenewal(id: string, name: string, renewOn: string, lead: RenewalLead | null, alerts: Profile['alerts']) {
  if (lead === null) {
    await cancelReminder(id)
    return false
  }
  const when = readDate(reminderDay(renewOn, lead))
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    {
      title: name || 'Subscription renewal',
      body: lead === 0 ? 'Renews today' : `Renews on ${longDate(renewOn)}`,
      when: { at: when },
      category: 'tasks',
    },
    alerts,
  ).catch(() => false)
}
