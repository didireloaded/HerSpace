import { router } from 'expo-router'
import { consentGranted, consentInfo, consentKeys, defaultProfile, type ConsentKey } from '@/model'
import { useOnboarding } from '@/onboarding'
import { Step } from '@/onboarding-step'
import { ListGroup, Notice, ToggleRow } from '@/ui'

// A08 Privacy first. Everything starts off; turning something on records when and which version.
export default function OnboardingPrivacy() {
  const { draft, update } = useOnboarding()
  const granted = (key: ConsentKey) => consentGranted({ ...defaultProfile, consents: draft.consents }, key)
  return (
    <Step step={4} title="Privacy first" intro="Your records stay on this phone. Nothing is shared unless you choose to share it." next="Continue" onNext={() => router.push('/onboarding/home')}>
      <ListGroup boxed>
        {consentKeys.map((key) => (
          <ToggleRow
            key={key}
            title={consentInfo[key].title}
            subtitle={consentInfo[key].detail}
            value={granted(key)}
            onValueChange={(value) =>
              update({ consents: [...draft.consents, { key, granted: value, version: consentInfo[key].version, at: new Date().toISOString() }] })
            }
          />
        ))}
      </ListGroup>
      <Notice icon="lock" title="You can change your mind">
        Turn any of these off in Profile and settings, under Privacy. Camera, photos, microphone and notifications are only asked for when you use them.
      </Notice>
    </Step>
  )
}
