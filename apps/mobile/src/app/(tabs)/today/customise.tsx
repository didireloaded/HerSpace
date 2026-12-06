import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { defaultWidgets } from '@/model'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Body, FormError, Screen } from '@/ui'
import { sameWidgets, WidgetEditor } from '@/widgets'

export default function Customise() {
  const { profile, updateProfile, notify } = useStore()
  const [widgets, setWidgets] = useState(profile.widgets)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function saveLayout() {
    setPending(true)
    setError('')
    try {
      await updateProfile((current) => ({ ...current, widgets }))
      notify('Today layout saved')
      goBack()
    } catch (cause) {
      setError(errorText(cause))
    } finally {
      setPending(false)
    }
  }
  return (
    <Screen>
      <Body muted>Choose which sections appear on Today and in what order.</Body>
      <WidgetEditor widgets={widgets} spaces={profile.spaces} onChange={setWidgets} />
      <View style={{ gap: space.s }}>
        <FormError message={error} />
        <Action pending={pending} disabled={sameWidgets(widgets, profile.widgets)} onPress={() => void saveLayout()}>
          Save layout
        </Action>
        <Action secondary disabled={sameWidgets(widgets)} onPress={() => setWidgets(defaultWidgets)}>
          Restore default order
        </Action>
      </View>
    </Screen>
  )
}
