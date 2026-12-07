import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { blankDoc, isDateKey, longDate, readDate, reminderDay, renewalLeadLabels, renewalLeads, type Profile, type RenewalLead } from '@/model'
import { PhotoField } from '@/photo-field'
import { ReminderHint } from '@/reminder-hint'
import { cancelReminder, syncReminder } from '@/reminders'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Chip, DateField, ErrorState, Field, FormSheet, Input, LoadingState, Screen, Small, SwitchField } from '@/ui'

// CAREER-10 and LEARN-13 Add or edit a certificate. The renewal date is the one printed on it. No membership or registration numbers are stored, and no renewal rules are looked up.
export default function CertificateForm() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { docs, status, save, remove, notify, profile, reload } = useStore()
  const existing = id ? docs.find((d) => d.id === id && d.area === 'certificate') : undefined
  const [title, setTitle] = useState(existing?.title ?? '')
  const [issuer, setIssuer] = useState(existing?.fields.issuer ?? '')
  const [photo, setPhoto] = useState(existing?.file ?? '')
  const [issuedOn, setIssuedOn] = useState(existing?.issuedOn ?? '')
  const [renewOn, setRenewOn] = useState(existing?.renewOn ?? '')
  const [remind, setRemind] = useState(existing ? existing.remindDays !== null : true)
  const [lead, setLead] = useState<RenewalLead>(existing?.remindDays ?? 30)
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const name = existing ? 'Certificate' : 'New certificate'

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: name }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: name }} />
        <LoadingState rows={3} />
      </Screen>
    )
  if (id && !existing)
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Certificate' }} />
        <ErrorState message="This certificate could not be found. It may have been removed." onRetry={() => router.back()} />
      </Screen>
    )

  const hasRenewal = isDateKey(renewOn)

  return (
    <>
      <Stack.Screen options={{ title: name }} />
      <FormSheet
        fullScreen
        submit="Save"
        onSubmit={async () => {
          if (!title.trim()) return 'Enter the name of the certificate.'
          if (issuedOn && !isDateKey(issuedOn)) return 'Check the issued date.'
          if (renewOn && !isDateKey(renewOn)) return 'Check the renewal date.'
          const remindDays = hasRenewal && remind ? lead : null
          const oldFile = existing?.file ?? ''
          const file = photo && photo !== oldFile ? keepFile(photo, existing?.id ?? `certificate-${Date.now()}`, 'docs') : photo
          const base = existing ? stripMeta(existing) : blankDoc('certificate')
          const doc = await save(
            'doc',
            { ...base, title: title.trim(), file, issuedOn, renewOn, remindDays, notes: notes.trim(), fields: { ...base.fields, issuer: issuer.trim() } },
            existing?.id,
          )
          if (oldFile && oldFile !== file) discardPhoto(oldFile)
          const scheduled = await scheduleRenewal(doc.id, title.trim(), renewOn, remindDays, profile.alerts)
          goBack()
          notify(remindDays === null ? 'Certificate saved' : scheduled ? 'Certificate saved with a reminder' : 'Certificate saved without a reminder')
        }}
        onDelete={
          existing &&
          (async () => {
            await cancelReminder(existing.id).catch(() => undefined)
            await remove('doc', existing.id)
            discardPhoto(existing.file)
            goBack()
            notify('Certificate removed')
          })
        }
        deleteLabel="Remove this certificate?"
      >
        <Small>Use the renewal date printed on your certificate. Membership and registration numbers are not stored.</Small>
        <Field label="Certificate">
          <Input value={title} onChangeText={setTitle} maxLength={120} />
        </Field>
        <Field label="Issued by" optional>
          <Input value={issuer} onChangeText={setIssuer} maxLength={120} />
        </Field>
        <PhotoField label="Photo of the certificate" value={photo} onChange={setPhoto} />
        <DateField label="Issued on" value={issuedOn} onChange={setIssuedOn} optional />
        <DateField label="Renewal date" value={renewOn} onChange={setRenewOn} optional />
        {hasRenewal ? (
          <>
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
          </>
        ) : null}
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline />
        </Field>
        {hasRenewal ? <Small>{`Renews on ${longDate(renewOn)}`}</Small> : null}
      </FormSheet>
    </>
  )
}

// One local notification at 09:00 on the reminder day. Nothing is sent to a server.
// Returns false when no reminder is scheduled (off, no permission, or the time has already passed).
async function scheduleRenewal(id: string, title: string, renewOn: string, lead: RenewalLead | null, alerts: Profile['alerts']) {
  if (lead === null || !isDateKey(renewOn)) {
    await cancelReminder(id).catch(() => undefined)
    return false
  }
  const when = readDate(reminderDay(renewOn, lead))
  when.setHours(9, 0, 0, 0)
  return syncReminder(
    id,
    {
      title: `${title} renewal`,
      body: lead === 0 ? `${title} renews today` : `${title} renews on ${longDate(renewOn)}`,
      when: { at: when },
      category: 'tasks',
    },
    alerts,
  ).catch(() => false)
}
