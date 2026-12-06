import { router } from 'expo-router'
import { interests } from '@/model'
import { rankWidgets, useOnboarding } from '@/onboarding'
import { Step } from '@/onboarding-step'
import { MultiChoices, Small } from '@/ui'

// A07 What matters to you? Used only to order Today. It never turns spaces on by itself.
export default function OnboardingGoals() {
  const { draft, update } = useOnboarding()
  return (
    <Step
      step={3}
      title="What would help most?"
      intro="Pick any that fit. We’ll put those sections first on Today."
      next="Continue"
      onNext={() => {
        update({ widgets: rankWidgets(draft.interests) })
        router.push('/onboarding/privacy')
      }}
    >
      <MultiChoices label="I want to" options={interests} value={draft.interests} onChange={(v) => update({ interests: v })} />
      <Small>This only changes the order of Today. Nothing is shared or used for marketing.</Small>
    </Step>
  )
}
