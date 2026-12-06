import { router, useNavigation, type Href } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useOnboarding } from '@/onboarding'
import { errorText, useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, FormError, ListGroup, Row, Screen } from '@/ui'

// A10 You’re ready. Saves every onboarding answer in one write, then offers a first step.
export default function OnboardingComplete() {
  const p = usePalette()
  const { draft } = useOnboarding()
  const { updateProfile } = useStore()
  const navigation = useNavigation()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function finish(then?: Href) {
    setPending(true)
    setError('')
    try {
      await updateProfile((current) => ({ ...current, ...draft, onboarded: true }))
      // Pop the root stack back to welcome, then swap welcome for Today, so Today opens
      // with no back button and nothing from setup left in history.
      navigation.getParent()?.dispatch({ type: 'POP_TO_TOP' })
      router.replace('/today')
      if (then) router.push(then)
    } catch (cause) {
      setError(errorText(cause, 'Couldn’t save your setup. Try again.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <Screen>
      <View style={{ gap: space.s }}>
        <Text accessibilityRole="header" style={[type.greeting, { color: p.ink, fontSize: 24, lineHeight: 30 }]}>
          {draft.name ? `You’re ready, ${draft.name}` : 'You’re ready'}
        </Text>
        <Text style={[type.body, { color: p.muted }]}>Your space is empty for now. Start with whatever is on your mind.</Text>
      </View>
      <ListGroup boxed>
        <Row icon="tasks" title="Add a task" subtitle="Something you need to do" onPress={() => void finish('/task')} />
        <Row icon="calendar" title="Add an event" subtitle="Something coming up" onPress={() => void finish('/plan')} />
        {draft.spaces.wardrobe ? <Row icon="shirt" title="Add clothing" subtitle="Start your wardrobe" onPress={() => void finish('/garment-add')} /> : null}
        {draft.spaces.journal ? <Row icon="journal" tone="stone" title="Write an entry" subtitle="Only for you" onPress={() => void finish('/entry')} /> : null}
      </ListGroup>
      <FormError message={error} />
      <Action pending={pending} onPress={() => void finish()}>
        Open Her Space
      </Action>
    </Screen>
  )
}
