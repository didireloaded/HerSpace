import { useLocalSearchParams, Stack } from 'expo-router'
import { Text, View } from 'react-native'
import { goBack } from '@/hooks'
import { Card } from '@/kit'
import { longDate, shortDate, todayKey, dateKey } from '@/model'
import { errorText, useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, FormSheet, LoadingState, NotFoundState, PrivacyNote, Small } from '@/ui'
import { entryData, letterState } from './index'

// Opens a letter to future you once its day has come. Opening is recorded once and cannot be undone.
export default function FutureLetter() {
  const params = useLocalSearchParams<{ id?: string }>()
  const p = usePalette()
  const { entries, status, reload, save, remove, notify } = useStore()
  const entry = entries.find((e) => e.id === params.id)
  const today = todayKey()

  if (status.state === 'loading') return <LoadingState />
  if (status.state === 'error') return <ErrorState message={status.message} onRetry={reload} />
  if (!entry || entry.type !== 'future-letter') return <NotFoundState what="this letter" onBack={goBack} />

  const state = letterState(entry, today)

  async function open() {
    if (!entry) return
    try {
      await save('entry', entryData(entry, { openedAt: new Date().toISOString() }), entry.id)
    } catch (cause) {
      notify(errorText(cause), true)
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Letter to future you' }} />
      <FormSheet
        submit={state === 'ready' ? 'Not now' : 'Done'}
        onSubmit={async () => {
          goBack()
        }}
        deleteLabel="Delete this letter?"
        onDelete={async () => {
          await remove('entry', entry.id)
          goBack()
          notify('Letter deleted')
        }}
      >
        <PrivacyNote>Only you can read this. It stays on this phone.</PrivacyNote>
        <Card style={{ gap: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>
            {entry.deliverOn ? `Opens ${longDate(entry.deliverOn)}` : 'Opens on its day'}
          </Text>
          <Small>{`Written ${longDate(entry.date)}`}</Small>
          {state === 'ready' ? (
            <View style={{ gap: space.m }}>
              <Text style={[type.body, { color: p.muted }]}>This letter is ready. Opening it is recorded once.</Text>
              <Action icon="sun" onPress={() => void open()}>
                Open letter
              </Action>
            </View>
          ) : null}
          {state === 'opened' ? (
            <>
              <Small>{`Opened ${shortDate(dateKey(new Date(entry.openedAt ?? '')))}`}</Small>
              <Text selectable style={[type.body, { color: p.ink, lineHeight: 25 }]}>
                {entry.body}
              </Text>
            </>
          ) : null}
        </Card>
      </FormSheet>
    </>
  )
}
