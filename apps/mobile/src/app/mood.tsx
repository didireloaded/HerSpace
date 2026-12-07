import { Stack, useLocalSearchParams } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Alert, Text, TextInput, View } from 'react-native'
import { goBack } from '@/hooks'
import { Icon } from '@/icons'
import { Card, ChoiceChip, CircleButton } from '@/kit'
import {
  dateLabel,
  flowLabels,
  flows,
  isDateKey,
  moodLabels,
  moods,
  symptomLabels,
  symptoms,
  todayKey,
  type Flow,
  type Mood,
  type Symptom,
} from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { FormSheet } from '@/ui'

// T05 Daily check-in: every question can be skipped. Nothing here is scored or interpreted.
export default function CheckIn() {
  const p = usePalette()
  const params = useLocalSearchParams<{ id?: string; date?: string }>()
  const { moods: logs, profile, save, remove, notify } = useStore()
  const log = logs.find((m) => m.id === params.id)
  const date = log?.date ?? (params.date && isDateKey(params.date) ? params.date : todayKey())
  const initial = {
    symptoms: log?.symptoms ?? ([] as Symptom[]),
    flow: log?.flow ?? ('' as Flow | ''),
    mood: log?.mood ?? ('' as Mood | ''),
    note: log?.note ?? '',
  }
  const [picked, setPicked] = useState<Symptom[]>(initial.symptoms)
  const [flow, setFlow] = useState<Flow | ''>(initial.flow)
  const [mood, setMood] = useState<Mood | ''>(initial.mood)
  const [note, setNote] = useState(initial.note)
  // Flow is asked only in the opt-in cycle space, or when an earlier check-in already recorded it.
  const askFlow = profile.spaces.cycle || !!initial.flow

  const dirty =
    picked.join() !== initial.symptoms.join() || flow !== initial.flow || mood !== initial.mood || note !== initial.note

  function close() {
    if (!dirty) return goBack()
    Alert.alert('Discard this check-in?', 'What you chose hasn’t been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: goBack },
    ])
  }

  // "None" clears the others; choosing a symptom clears "None".
  function toggle(s: Symptom) {
    setPicked((current) => {
      if (current.includes(s)) return current.filter((x) => x !== s)
      if (s === 'none') return ['none']
      return [...current.filter((x) => x !== 'none'), s]
    })
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <FormSheet
        fullScreen
        submit={log ? 'Save changes' : 'Save check-in'}
        onSubmit={async () => {
          if (!picked.length && !flow && !mood && !note.trim()) return 'Choose at least one thing to log, or close without saving.'
          await save('mood', { date, symptoms: picked, flow, mood, note: note.trim() }, log?.id)
          goBack()
          notify(log ? 'Check-in updated' : 'Check-in saved')
        }}
        onDelete={
          log &&
          (async () => {
            await remove('mood', log.id)
            goBack()
            notify('Check-in deleted')
          })
        }
        deleteLabel="Delete this check-in?"
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <CircleButton icon="x" label="Close" onPress={close} />
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[type.section, { color: p.ink, fontWeight: '500' }]}>
              Daily check-in
            </Text>
            <Text style={[type.small, { color: p.muted }]}>
              {date === todayKey() ? 'Take a moment for yourself' : dateLabel(date)}
            </Text>
          </View>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={[type.title, { color: p.ink, fontSize: 28, lineHeight: 34 }]}>How are you feeling?</Text>
          <Text style={[type.small, { color: p.muted }]}>Choose what you want to log.</Text>
        </View>

        <Group title="Symptoms" hint="Optional. Choose all that apply.">
          {symptoms.map((s) => (
            <ChoiceChip key={s} multi inCard label={symptomLabels[s]} selected={picked.includes(s)} onPress={() => toggle(s)} />
          ))}
        </Group>

        {askFlow ? (
          <Group title="Menstrual flow (optional)">
            {flows.map((f) => (
              <ChoiceChip key={f} inCard grow label={flowLabels[f]} selected={flow === f} onPress={() => setFlow(flow === f ? '' : f)} />
            ))}
          </Group>
        ) : null}

        <Group title="Mood" hint="You can skip any question. Tap again to clear.">
          {moods.map((m) => (
            <ChoiceChip key={m} inCard label={moodLabels[m]} selected={mood === m} onPress={() => setMood(mood === m ? '' : m)} />
          ))}
        </Group>

        <Card style={{ gap: space.s }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>Notes</Text>
          <TextInput
            accessibilityLabel="Notes"
            value={note}
            onChangeText={setNote}
            maxLength={500}
            multiline
            placeholder="Write something for yourself…"
            placeholderTextColor={p.muted}
            style={[type.body, { color: p.ink, minHeight: 72, textAlignVertical: 'top', padding: 0 }]}
          />
        </Card>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
          <Icon name="lock" size={16} color={p.muted} />
          <Text style={[type.small, { flex: 1, color: p.muted }]}>Only you can see your check-ins.</Text>
        </View>
      </FormSheet>
    </>
  )
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const p = usePalette()
  return (
    <Card style={{ gap: space.m }}>
      <Text accessibilityRole="header" style={[type.rowTitle, { color: p.ink }]}>
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>{children}</View>
      {hint ? <Text style={[type.small, { color: p.muted, fontSize: 13 }]}>{hint}</Text> : null}
    </Card>
  )
}
