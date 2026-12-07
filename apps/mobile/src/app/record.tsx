import { isDayKey, parseMoneyInput, parseVoiceNote } from '@her-space/domain'
import {
  AudioQuality,
  IOSOutputFormat,
  RecordingPresets,
  type RecordingOptions,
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
import { CaptureUnavailable, requestSpeechPermission, transcribeVoiceNote } from '@/capture-native'
import { deniedText, discardPhoto, keepFile } from '@/media'
import { todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, Body, FormError, IconTile, Notice, PermissionState, PrivacyNote, Screen } from '@/ui'
import { draftsFrom, VoiceDraftList, type VoiceDraft } from '@/voice-drafts'

// The on-device recogniser reads 16 kHz mono. On iOS that is linear PCM in a .wav file.
// Android's MediaRecorder cannot write WAV, so it keeps AAC at 16 kHz mono in .m4a.
const HIGH = RecordingPresets.HIGH_QUALITY
const voiceOptions: RecordingOptions = {
  ...HIGH,
  extension: '.wav',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 256000,
  android: { ...HIGH.android, extension: '.m4a' },
  ios: {
    ...HIGH.ios,
    extension: '.wav',
    sampleRate: 16000,
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.MAX,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
}

const defaultCurrency = 'NAD'
const locale = 'en-US'

type Phase = 'record' | 'listening' | 'drafts' | 'error'

// J04 Voice journal. The microphone and speech recognition are requested when you tap Record.
// Recording stops if the app goes to the background. The note is read on this phone, split into
// drafts you check, and nothing is written until you tap Save.
export default function Record() {
  const p = usePalette()
  const { save, notify } = useStore()
  const recorder = useAudioRecorder(voiceOptions)
  const state = useAudioRecorderState(recorder)
  const [denied, setDenied] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<Phase>('record')
  const [speechOff, setSpeechOff] = useState(false)
  const [audioUri, setAudioUri] = useState('')
  const [drafts, setDrafts] = useState<VoiceDraft[]>([])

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
      // A refusal here is not fatal: the note is still recorded and saved as a typed diary entry.
      setSpeechOff((await requestSpeechPermission()) === 'denied')
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
      await recorder.prepareToRecordAsync()
      recorder.record()
    } catch {
      setError('Couldn’t start recording. Check that no other app is using the microphone and try again.')
    } finally {
      setBusy(false)
    }
  }

  // The audio is copied to permanent storage only when it goes into a diary entry.
  function saveAudioEntry(uri: string, body = '') {
    const kept = keepFile(uri, randomUUID(), 'audio')
    router.replace({ pathname: '/entry', params: body ? { audio: kept, body } : { audio: kept } })
  }

  async function finish() {
    setBusy(true)
    setError('')
    try {
      await recorder.stop()
      await setAudioModeAsync({ allowsRecording: false })
      const uri = recorder.uri
      if (!uri) throw new Error('No recording')
      setAudioUri(uri)
      if (speechOff) {
        saveAudioEntry(uri)
        notify('Saved without transcript. Speech recognition is off.')
        return
      }
      await transcribe(uri)
    } catch {
      setError('The recording couldn’t be saved. Try recording again.')
    } finally {
      setBusy(false)
    }
  }

  async function transcribe(uri: string) {
    setPhase('listening')
    try {
      const transcript = await transcribeVoiceNote(uri, locale)
      const today = todayKey()
      if (!isDayKey(today)) throw new Error('Bad day key')
      const segments = transcript.trim() ? parseVoiceNote(transcript, today, defaultCurrency) : []
      if (segments.length === 0) {
        saveAudioEntry(uri)
        notify('Nothing heard in that note. Saved the audio.')
        return
      }
      setDrafts(draftsFrom(segments, defaultCurrency))
      setPhase('drafts')
    } catch (cause) {
      if (cause instanceof CaptureUnavailable) {
        saveAudioEntry(uri)
        notify('Saved without transcript')
      } else {
        // The audio stays in the cache copy and nothing is written, so retry is safe.
        setPhase('error')
      }
    }
  }

  if (denied)
    return (
      <Screen>
        <PermissionState what="Microphone access" why={deniedText('microphone').split('.')[0] + '.'} manualLabel="Write an entry instead" onManual={() => router.replace('/entry')} />
      </Screen>
    )

  if (phase === 'listening')
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: space.l, paddingVertical: space.x3 }}>
          <IconTile icon="mic" tone="lilac" size={72} />
          <Body muted>Listening back to your note…</Body>
        </View>
      </Screen>
    )

  if (phase === 'error')
    return (
      <Screen>
        <Notice title="Couldn’t read this note">Your recording is still here and nothing was saved. Try again, or keep the audio and type the entry yourself.</Notice>
        <Action pending={busy} onPress={() => void transcribe(audioUri)}>
          Try again
        </Action>
        <Action secondary onPress={() => saveAudioEntry(audioUri)}>
          Keep audio and write it
        </Action>
      </Screen>
    )

  if (phase === 'drafts')
    return (
      <Screen>
        <VoiceDraftList
          initial={drafts}
          onSave={async (d) => {
            if (d.kind === 'purchase') {
              const parsed = parseMoneyInput(d.amount, d.currency)
              if (!parsed || parsed.amountMinor <= 0 || !d.date) throw new Error('Incomplete purchase')
              await save('purchase', {
                item: d.item.trim(),
                merchant: '',
                date: d.date,
                amountMinor: parsed.amountMinor,
                currency: d.currency,
                scope: 'personal',
                source: 'voice',
                returnBy: '',
                warrantyUntil: '',
                notes: '',
              })
            } else {
              await save('task', {
                title: d.text.trim(),
                category: '',
                due: d.due,
                time: '',
                priority: 'normal',
                notes: '',
                repeat: 'none',
                remind: '',
                done: false,
                doneDates: [],
                archived: false,
              })
            }
          }}
          onDone={(diary, saved) => {
            if (diary) {
              saveAudioEntry(audioUri, diary)
              if (saved > 0) notify(saved === 1 ? '1 draft saved' : `${saved} drafts saved`)
            } else {
              // No diary entry, so the audio is not kept.
              discardPhoto(audioUri)
              router.back()
              notify(saved === 1 ? '1 draft saved' : `${saved} drafts saved`)
            }
          }}
          onCancel={() => {
            // Cancel keeps nothing: the cached recording goes too.
            discardPhoto(audioUri)
            router.back()
          }}
        />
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
      {speechOff ? (
        <Notice title="Speech recognition is off">Your note will be saved as audio, and you can type the entry yourself.</Notice>
      ) : null}
      {state.isRecording ? (
        <Action icon="stop" pending={busy} onPress={() => void finish()}>
          Stop and keep
        </Action>
      ) : (
        <Action icon="mic" pending={busy} onPress={() => void start()}>
          Record
        </Action>
      )}
      <PrivacyNote>Voice notes are read on this phone and never uploaded.</PrivacyNote>
    </Screen>
  )
}
