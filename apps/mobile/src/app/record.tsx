import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio'
import { randomUUID } from 'expo-crypto'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { AppState, Text, View } from 'react-native'
import { formatDuration } from '@/audio'
import { deniedText, keepFile } from '@/media'
import { space, type, usePalette } from '@/theme'
import { Action, Body, FormError, IconTile, PermissionState, PrivacyNote, Screen } from '@/ui'

// J04 Voice journal. The microphone is requested only when you tap Record. Recording stops
// if the app goes to the background. There is no transcription; the audio stays on this phone.
export default function Record() {
  const p = usePalette()
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const state = useAudioRecorderState(recorder)
  const [denied, setDenied] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' && recorder.isRecording) void finish()
    })
    return () => sub.remove()
    // finish reads the recorder, which is stable for this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder])

  async function start() {
    setError('')
    setBusy(true)
    try {
      const permission = await requestRecordingPermissionsAsync()
      if (!permission.granted) {
        setDenied(true)
        return
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      await recorder.prepareToRecordAsync()
      recorder.record()
    } catch {
      setError('Couldn’t start recording. Check that no other app is using the microphone and try again.')
    } finally {
      setBusy(false)
    }
  }

  async function finish() {
    setBusy(true)
    try {
      await recorder.stop()
      await setAudioModeAsync({ allowsRecording: false })
      const uri = recorder.uri
      if (!uri) throw new Error('No recording')
      const kept = keepFile(uri, randomUUID(), 'audio')
      router.replace({ pathname: '/entry', params: { audio: kept } })
    } catch {
      setError('The recording couldn’t be saved. Try recording again.')
    } finally {
      setBusy(false)
    }
  }

  if (denied)
    return (
      <Screen>
        <PermissionState what="Microphone access" why={deniedText('microphone').split('.')[0] + '.'} manualLabel="Write an entry instead" onManual={() => router.replace('/entry')} />
      </Screen>
    )

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: space.l, paddingVertical: space.x3 }}>
        <IconTile icon="mic" tone={state.isRecording ? 'lilac' : 'stone'} size={72} />
        <Text
          accessibilityLabel={`Recorded ${formatDuration(state.durationMillis)}`}
          style={[type.greeting, { color: p.ink, fontSize: 34, lineHeight: 40, fontVariant: ['tabular-nums'] }]}
        >
          {formatDuration(state.durationMillis)}
        </Text>
        <Body muted>{state.isRecording ? 'Recording. Tap stop when you’re done.' : 'Tap record and speak freely.'}</Body>
      </View>
      <FormError message={error} />
      {state.isRecording ? (
        <Action icon="stop" pending={busy} onPress={() => void finish()}>
          Stop and keep
        </Action>
      ) : (
        <Action icon="mic" pending={busy} onPress={() => void start()}>
          Record
        </Action>
      )}
      <PrivacyNote>Voice notes stay on this phone. They aren’t transcribed.</PrivacyNote>
    </Screen>
  )
}
