import { router } from 'expo-router'
import { useOnboarding } from '@/onboarding'
import { Step } from '@/onboarding-step'
import { SpaceToggles } from '@/space-toggles'
import { Small } from '@/ui'

// A06 Choose your spaces. Each space is optional and can change at any time.
export default function OnboardingSpaces() {
  const { draft, update } = useOnboarding()
  return (
    <Step step={2} title="Choose your spaces" intro="Turn on what you want to use. Today, your calendar and tasks are always there." next="Continue" onNext={() => router.push('/onboarding/goals')}>
      <SpaceToggles spaces={draft.spaces} onChange={(spaces) => update({ spaces })} />
      <Small>The private journal starts off. Turn it on if you want it. You can change any of this later in Manage spaces.</Small>
    </Step>
  )
}
