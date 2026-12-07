import { Stack } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { isDateKey, longDate, readDate, reminderDay, renewalLeadLabels, renewalLeads, type Profile, type RenewalLead } from '@/model'
import { cancelReminder, syncReminder } from '@/reminders'
import { useStore } from '@/store'
import { space } from '@/theme'
import { ReminderHint } from '@/reminder-hint'
import { Chip, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

// LIFE-02 Driver's licence renewal. The date is typed in from the licence. The licence number is never stored.
export default function LicenceForm() {
  const { licences, status, save, remove, notify, profile, reload } = useStore()
  const existing = licences[0]
  const [renewOn, setRenewOn] = useState(existing?.renewOn ?? '')
  const [remind, setRemind] = useState(existing ? existing.remindDays !== null : true)
  const [lead, setLead] = useState<RenewalLead>(existing?.remindDays ?? 30)
  const [notes, setNotes] = useState(existing?.notes ?? '')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Driver’s licence' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Driver’s licence' }} />
        <LoadingState rows={2} />
      </Screen>
    )

  return (
    <>
      <Stack.Screen options={{ title: 'Driver’s licence' }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!isDateKey(renewOn)) return 'Enter the renewal date printed on your licence.'
          const remindDays = remind ? lead : null
          const item = await save('licence', { title: 'Driver’s licence', renewOn, remindDays, notes: notes.trim() }, existing?.id)
          const scheduled = await scheduleRenewal(item.id, renewOn, remindDays, profile.alerts)
          goBack()
          notify(remindDays === null ? 'Renewal saved' : scheduled ? 'Renewal saved with a reminder' : 'Renewal saved without a reminder')
        }}
        onDelete={
          existing &&
          (async () => {
            await remove('licence', existing.id)
            goBack()
            notify('Renewal removed')
          })
        }
        deleteLabel="Remove this renewal?"
      >
        <Small>Use the renewal date printed on your licence. The licence number is not stored.</Small>
        <DateField label="Renewal date" value={renewOn} onChange={setRenewOn} />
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
        <ReminderHint category="tasks" />
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        {renewOn && isDateKey(renewOn) ? <Small>{`Renews on ${longDate(renewOn)}`}</Small> : null}
      </FormSheet>
    </>
  )
}

// One local notification at 09:00 on the reminder day. Nothing is sent to a server.
// Returns false when no reminder is scheduled (off, no permission, or the time has already passed).
async function scheduleRenewal(id: string, renewOn: string, lead: RenewalLead | null, alerts: Profile['alerts']) {
  if (lead === null) {
    await cancelReminder(id)
    return false
  }
  const when = readDate(reminderDay(renewOn, lead))
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    {
      title: 'Driver’s licence renewal',
      body: lead === 0 ? 'Your licence renews today' : `Your licence renews on ${longDate(renewOn)}`,
      when: { at: when },
      category: 'tasks',
    },
    alerts,
  ).catch(() => false)
}
