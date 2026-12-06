import { useEffect, useState } from 'react'
import { Linking, View } from 'react-native'
import type { Alerts } from '@/model'
import { askNotificationPermission, notificationPermission, type PermissionState } from '@/reminders'
import { errorText, useResyncReminders, useStore } from '@/store'
import { space } from '@/theme'
import { Action, FormError, ListGroup, Notice, Pair, Screen, SectionHead, Small, TimeField, ToggleRow } from '@/ui'

// Z04 Notifications. Local reminders on this phone, by category, with quiet hours.
export default function NotificationSettings() {
  const { profile, updateProfile, notify } = useStore()
  const resync = useResyncReminders()
  const [alerts, setAlerts] = useState<Alerts>(profile.alerts)
  const [permission, setPermission] = useState<PermissionState | 'checking'>('checking')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    void notificationPermission().then(setPermission)
  }, [])

  const set = (key: keyof Alerts, value: boolean | string) => setAlerts((a) => ({ ...a, [key]: value }))
  const changed = JSON.stringify(alerts) !== JSON.stringify(profile.alerts)

  async function save() {
    setPending(true)
    setError('')
    try {
      let state = permission
      if (Object.entries(alerts).some(([k, v]) => v === true && !k.startsWith('quiet')) && state === 'undetermined') {
        state = await askNotificationPermission()
        setPermission(state)
      }
      await updateProfile((c) => ({ ...c, alerts }))
      await resync(alerts)
      notify(state === 'granted' || state === 'unsupported' ? 'Notification settings saved' : 'Saved. Allow notifications in Settings to receive them.')
    } catch (cause) {
      setError(errorText(cause))
    } finally {
      setPending(false)
    }
  }

  const rows: { key: keyof Alerts; title: string; subtitle: string }[] = [
    { key: 'tasks', title: 'Tasks, habits and goals', subtitle: 'At the reminder time you set' },
    { key: 'events', title: 'Events and appointments', subtitle: 'Before they start' },
    { key: 'routines', title: 'Beauty routines', subtitle: 'At the routine’s reminder time' },
    { key: 'wardrobe', title: 'Lent items', subtitle: 'On the day they’re due back' },
  ]

  return (
    <Screen>
      {permission === 'unsupported' && <Notice>Reminders work in the phone app. This preview can’t send them, but your choices are saved.</Notice>}
      {permission === 'denied' && (
        <Notice title="Notifications are off for Her Space">
          Your phone is blocking them. Turn them on in Settings to receive reminders.
        </Notice>
      )}
      {permission === 'denied' && (
        <Action secondary onPress={() => void Linking.openSettings()}>
          Open phone settings
        </Action>
      )}
      <ListGroup boxed>
        {rows.map((r) => (
          <ToggleRow key={r.key} title={r.title} subtitle={r.subtitle} value={alerts[r.key] === true} onValueChange={(v) => set(r.key, v)} />
        ))}
      </ListGroup>
      <View style={{ gap: space.s }}>
        <SectionHead title="Quiet hours" />
        <Pair>
          <TimeField label="From" value={alerts.quietStart} onChange={(v) => set('quietStart', v)} optional />
          <TimeField label="Until" value={alerts.quietEnd} onChange={(v) => set('quietEnd', v)} optional />
        </Pair>
        <Small>Reminders that fall in quiet hours arrive when they end. Times use your phone’s clock.</Small>
      </View>
      <FormError message={error} />
      <Action pending={pending} disabled={!changed} onPress={() => void save()}>
        Save preferences
      </Action>
    </Screen>
  )
}
