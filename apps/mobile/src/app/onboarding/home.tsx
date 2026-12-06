import { router } from 'expo-router'
import { useOnboarding } from '@/onboarding'
import { Step } from '@/onboarding-step'
import { WidgetEditor } from '@/widgets'

// A09 Make it yours
export default function OnboardingHome() {
  const { draft, update } = useOnboarding()
  return (
    <Step step={5} title="Make Today yours" intro="Reorder or hide sections. The tabs at the bottom always stay the same." next="Continue" onNext={() => router.push('/onboarding/complete')}>
      <WidgetEditor widgets={draft.widgets} spaces={draft.spaces} onChange={(widgets) => update({ widgets })} />
    </Step>
  )
}
