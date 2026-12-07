import { randomUUID } from 'expo-crypto'
import { Redirect, Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import type { DataOf } from '@/db'
import { goBack } from '@/hooks'
import { addDays, isDateKey, longDate, todayKey } from '@/model'
import { askNotificationPermission, notificationPermission, syncReminder, type PermissionState } from '@/reminders'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { Action, DateField, ErrorState, Field, FormSheet, Input, LoadingState, NotFoundState, PrivacyNote, Small } from '@/ui'
import {
  futureLetterTitle,
  isWellbeingKind,
  kindOf,
  kindType,
  letterReminder,
  letterState,
  restDayTitle,
  type WellbeingKind,
} from './index'

const titles: Record<WellbeingKind, string> = {
  unsent: 'Unsent letter',
  future: 'Letter to future you',
  achievements: 'Achievement',
  rest: 'Rest day',
}

const newTitles: Record<WellbeingKind, string> = {
  unsent: 'New unsent letter',
  future: 'New letter to future you',
  achievements: 'New achievement',
  rest: 'Plan a rest day',
}

const saveLabels: Record<WellbeingKind, string> = {
  unsent: 'Save letter',
  future: 'Save letter',
  achievements: 'Save achievement',
  rest: 'Save rest day',
}

const nouns: Record<WellbeingKind, string> = {
  unsent: 'letter',
  future: 'letter',
  achievements: 'achievement',
  rest: 'rest day',
}

// Creates or edits the records a person writes themselves. Sealed future letters stay editable until their day.
export default function WellbeingEditor() {
  const params = useLocalSearchParams<{ kind?: string; id?: string }>()
  const { entries, profile, status, reload, save, remove, notify } = useStore()
  const existing = entries.find((e) => e.id === params.id)
  const kind: WellbeingKind | null = existing ? kindOf(existing) : isWellbeingKind(params.kind) ? params.kind : null
  const today = todayKey()

  const [headline, setHeadline] = useState(existing?.title ?? '')
  const [body, setBody] = useState(existing?.body ?? '')
  const [date, setDate] = useState(existing?.date ?? today)
  const [deliverOn, setDeliverOn] = useState(existing?.deliverOn || addDays(today, 365))
  const [permission, setPermission] = useState<PermissionState>('undetermined')

  useEffect(() => {
    void notificationPermission().then(setPermission)
  }, [])

  if (!profile.spaces.journal) return <SpaceOff title="Wellbeing" space="Private journal" />
  if (status.state === 'loading') return <LoadingState />
  if (status.state === 'error') return <ErrorState message={status.message} onRetry={reload} />
  if (!kind) return <NotFoundState what="this entry" onBack={goBack} />
  if (existing && kind === 'future' && letterState(existing, today) !== 'sealed') {
    return <Redirect href={{ pathname: '/life/wellbeing/letter', params: { id: existing.id } }} />
  }

  const reminderText =
    permission === 'granted'
      ? profile.alerts.tasks
        ? ''
        : 'Task reminders are off in settings, so no reminder will be sent. The letter still opens here.'
      : permission === 'undetermined'
        ? 'Notifications are not allowed yet, so no reminder is sent until you allow them.'
        : 'Notifications are off for Her Space, so no reminder is sent. The letter still opens here.'

  async function submit(): Promise<string | void> {
    if (!kind) return
    if (kind === 'achievements' && !headline.trim()) return 'Name the achievement.'
    if (kind !== 'future' && !isDateKey(date)) return 'Choose a date.'
    if (kind === 'unsent' || kind === 'future') {
      if (!body.trim()) return 'Write the letter before saving.'
    }
    if (kind === 'future') {
      if (!isDateKey(deliverOn)) return 'Choose a date.'
      if (deliverOn <= today) return 'Choose a day after today.'
    }

    const data: DataOf<'entry'> = {
      title:
        kind === 'future'
          ? futureLetterTitle
          : kind === 'rest'
            ? restDayTitle
            : headline.trim() || 'Unsent letter',
      body: body.trim(),
      date: kind === 'future' ? existing?.date || today : date,
      mood: existing?.mood ?? '',
      tags: existing?.tags ?? [],
      photos: existing?.photos ?? [],
      audio: existing?.audio ?? '',
      prompt: '',
      type: kindType[kind],
      deliverOn: kind === 'future' ? deliverOn : '',
      openedAt: kind === 'future' ? (existing?.openedAt ?? '') : '',
    }
    const saved = await save('entry', data, existing?.id ?? randomUUID())

    if (kind === 'future') {
      const scheduled = await syncReminder(saved.id, letterReminder(deliverOn), profile.alerts).catch(() => false)
      goBack()
      notify(scheduled ? 'Letter saved' : 'Letter saved without a reminder')
      return
    }
    goBack()
    notify('Saved')
  }

  return (
    <>
      <Stack.Screen options={{ title: existing ? titles[kind] : newTitles[kind] }} />
      <FormSheet
        submit={saveLabels[kind]}
        onSubmit={submit}
        deleteLabel={`Delete this ${nouns[kind]}?`}
        onDelete={
          existing &&
          (async () => {
            await remove('entry', existing.id)
            goBack()
            notify('Deleted')
          })
        }
      >
        {kind === 'unsent' ? (
          <>
            <PrivacyNote>Only you can read this. It stays unsent and stays on this phone.</PrivacyNote>
            <Field label="Title" optional>
              <Input value={headline} onChangeText={setHeadline} placeholder="Unsent letter" maxLength={100} />
            </Field>
            <DateField label="Date" value={date} onChange={setDate} />
            <Field label="Letter">
              <Input
                value={body}
                onChangeText={setBody}
                placeholder="Write what you need to say"
                maxLength={10000}
                multiline
                autoFocus={!existing}
              />
            </Field>
          </>
        ) : null}

        {kind === 'future' ? (
          <>
            <PrivacyNote>Only you can read this. It opens on the day you choose and goes to no one else.</PrivacyNote>
            <DateField label="Opens on" value={deliverOn} onChange={setDeliverOn} />
            {deliverOn > today ? <Small>{`Opens ${longDate(deliverOn)}. You can change this until then.`}</Small> : null}
            {reminderText ? (
              <>
                <Small>{reminderText}</Small>
                {permission === 'undetermined' ? (
                  <Action secondary onPress={() => void askNotificationPermission().then(setPermission)}>
                    Allow reminders
                  </Action>
                ) : null}
              </>
            ) : null}
            <Field label="Your letter">
              <Input
                value={body}
                onChangeText={setBody}
                placeholder="Write to the person you will be then"
                maxLength={10000}
                multiline
                autoFocus={!existing}
              />
            </Field>
          </>
        ) : null}

        {kind === 'achievements' ? (
          <>
            <PrivacyNote>Stored only on this phone.</PrivacyNote>
            <Field label="Achievement">
              <Input value={headline} onChangeText={setHeadline} placeholder="Name it" maxLength={100} autoFocus={!existing} />
            </Field>
            <DateField label="Date" value={date} onChange={setDate} />
            <Field label="Notes" optional>
              <Input value={body} onChangeText={setBody} placeholder="In your own words" maxLength={2000} multiline />
            </Field>
          </>
        ) : null}

        {kind === 'rest' ? (
          <>
            <PrivacyNote>Stored only on this phone.</PrivacyNote>
            <DateField label="Rest day" value={date} onChange={setDate} />
            <Field label="Notes" optional>
              <Input value={body} onChangeText={setBody} placeholder="What would make this day restful?" maxLength={2000} multiline />
            </Field>
          </>
        ) : null}
      </FormSheet>
    </>
  )
}
