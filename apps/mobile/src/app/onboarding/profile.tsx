import { router } from 'expo-router'
import { useOnboarding } from '@/onboarding'
import { Step } from '@/onboarding-step'
import { Field, Input, Small, SwitchField } from '@/ui'

// A05 Your profile. Only what’s needed; nothing is public.
export default function OnboardingProfile() {
  const { draft, update } = useOnboarding()
  return (
    <Step step={1} title="What should we call you?" intro="Your name appears on Today. You can leave it blank." next="Continue" onNext={() => { update({ name: draft.name.trim() }); router.push('/onboarding/spaces') }}>
      <Field label="First name" optional>
        <Input value={draft.name} onChangeText={(name) => update({ name })} maxLength={40} autoCapitalize="words" textContentType="givenName" autoFocus />
      </Field>
      <SwitchField
        label="I’m 18 or older"
        detail="Community and marketplace spaces will be for adults only when they open. Your age is never shown to anyone."
        value={draft.adult}
        onChange={(adult) => update({ adult })}
      />
      <Small>You can change both in Profile and settings.</Small>
    </Step>
  )
}
