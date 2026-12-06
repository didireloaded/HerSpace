import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { consentGranted, consentInfo, consentKeys, type ConsentKey } from '@/model'
import { errorText, useStore } from '@/store'
import { FormError, ListGroup, Row, Screen, SectionHead, Small, ToggleRow } from '@/ui'

// Z07 Privacy and consent. Every change is kept with its time and version.
export default function Privacy() {
  const { profile, updateProfile } = useStore()
  const [error, setError] = useState('')
  function setConsent(key: ConsentKey, granted: boolean) {
    setError('')
    void updateProfile((c) => ({
      ...c,
      consents: [...c.consents, { key, granted, version: consentInfo[key].version, at: new Date().toISOString() }],
    })).catch((cause) => setError(errorText(cause)))
  }
  const history = [...profile.consents].reverse().slice(0, 20)
  return (
    <Screen>
      <ListGroup boxed>
        {consentKeys.map((key) => (
          <ToggleRow key={key} title={consentInfo[key].title} subtitle={consentInfo[key].detail} value={consentGranted(profile, key)} onValueChange={(v) => setConsent(key, v)} />
        ))}
      </ListGroup>
      <FormError message={error} />
      <Small>Camera, photos, microphone and notifications are asked for only when you use them, and you can change them in your phone’s Settings.</Small>
      <View>
        <SectionHead title="History" />
        {history.length ? (
          <ListGroup>
            {history.map((c, i) => (
              <Row
                key={`${c.at}-${i}`}
                title={`${consentInfo[c.key].title}: ${c.granted ? 'on' : 'off'}`}
                subtitle={`${new Date(c.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · version ${c.version}`}
              />
            ))}
          </ListGroup>
        ) : (
          <Small>No changes yet. Everything above is off.</Small>
        )}
      </View>
      <ListGroup boxed>
        <Row icon="people" title="Shared access" subtitle="Review who can see what" onPress={() => router.push('/settings/sharing')} />
      </ListGroup>
    </Screen>
  )
}
