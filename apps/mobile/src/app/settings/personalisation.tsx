import { kindMuted, suggestionKinds, type SuggestionKind } from '@her-space/domain'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { consentInfo } from '@/model'
import { errorText, useStore } from '@/store'
import { useSuggestions } from '@/suggest'
import { space, type, usePalette } from '@/theme'
import { FormError, ListGroup, PrivacyNote, Row, Screen, SectionHead, Small, ToggleRow } from '@/ui'

const kindTitle: Record<SuggestionKind, string> = {
  outfit: 'Outfit for tomorrow',
  'stale-task': 'Tasks left open',
  'goal-step': 'Goals without milestones',
}

// Personalisation: turns on-phone suggestions on or off and shows exactly what has been kept.
// There is no model and no server. Suggestions come from fixed rules over her own records.
export default function Personalisation() {
  const p = usePalette()
  const { updateProfile, notify } = useStore()
  const { enabled, learned, forget } = useSuggestions()
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const kept = suggestionKinds.filter((k) => learned.counts[k])

  function setEnabled(granted: boolean) {
    setError('')
    void updateProfile((c) => ({
      ...c,
      consents: [...c.consents, { key: 'suggestions', granted, version: consentInfo.suggestions.version, at: new Date().toISOString() }],
    })).catch((cause) => setError(errorText(cause)))
  }

  return (
    <Screen>
      <ListGroup boxed>
        <ToggleRow title="Suggestions on Today" subtitle="One at a time, with the reason shown" value={enabled} onValueChange={setEnabled} />
      </ListGroup>
      <FormError message={error} />

      <View>
        <SectionHead title="What it looks at" />
        <ListGroup boxed>
          <Row icon="calendar" title="Plans" subtitle="Whether tomorrow has something on" />
          <Row icon="shirt" title="Outfits" subtitle="Whether one is planned for tomorrow" />
          <Row icon="tasks" title="Tasks" subtitle="One-off tasks a week or more overdue" />
          <Row icon="target" title="Goals" subtitle="Goals that have no milestones yet" />
        </ListGroup>
      </View>
      <PrivacyNote>Journal, mood, cycle and health records are never used. Nothing leaves this phone.</PrivacyNote>

      <View>
        <SectionHead title="What it has kept" />
        {kept.length ? (
          <ListGroup boxed>
            {kept.map((k) => {
              const c = learned.counts[k]!
              return (
                <Row
                  key={k}
                  title={kindTitle[k]}
                  subtitle={`${c.used} used, ${c.dismissed} not now${kindMuted(learned, k) ? '. No longer shown' : ''}`}
                />
              )
            })}
          </ListGroup>
        ) : (
          <Small>Nothing yet. It keeps a count of suggestions you use and ones you skip, so it can stop showing a kind you never use.</Small>
        )}
      </View>

      {kept.length || learned.hidden.length ? (
        confirm ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 44 }}>
            <Text style={[type.body, { flex: 1, color: p.ink }]}>Delete what it has kept?</Text>
            <Pressable accessibilityRole="button" onPress={() => setConfirm(false)} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ color: p.ink, fontWeight: '600' }}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              style={{ minHeight: 44, justifyContent: 'center' }}
              onPress={() => {
                setError('')
                forget()
                  .then(() => {
                    setConfirm(false)
                    notify('Deleted')
                  })
                  .catch((cause) => setError(errorText(cause)))
              }}
            >
              <Text style={{ color: p.danger, fontWeight: '600' }}>Delete</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setConfirm(true)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'center' }}>
            <Text style={{ color: p.danger, fontWeight: '600', fontSize: 15 }}>Delete what it has kept</Text>
          </Pressable>
        )
      ) : null}
    </Screen>
  )
}
