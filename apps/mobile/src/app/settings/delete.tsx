import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { discardAllMedia } from '@/media'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Body, Field, FormError, Input, Notice, Screen, Small } from '@/ui'

const WORD = 'DELETE'

// Z11 Delete my data. Without accounts this erases everything on this phone.
export default function DeleteData() {
  const { eraseAll } = useStore()
  const [typed, setTyped] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  return (
    <Screen>
      <Body>This erases every event, task, journal entry, photo, voice note, wardrobe item, routine and setting in Her Space on this phone.</Body>
      <Notice title="This can’t be undone">
        There’s no account or cloud copy, so nothing can be restored afterwards. Export your data first if you want to keep a copy.
      </Notice>
      <Action secondary icon="download" onPress={() => router.push('/settings/export')}>
        Export first
      </Action>
      <View style={{ gap: space.s }}>
        <Field label={`Type ${WORD} to confirm`}>
          <Input value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} accessibilityLabel={`Type ${WORD} to confirm`} />
        </Field>
        <FormError message={error} />
        <Action
          danger
          pending={pending}
          disabled={typed.trim() !== WORD}
          onPress={() => {
            setPending(true)
            setError('')
            eraseAll()
              .then(() => {
                discardAllMedia()
                router.replace('/settings/deletion')
              })
              .catch((cause) => setError(errorText(cause, 'Couldn’t erase everything. Some data may remain. Try again.')))
              .finally(() => setPending(false))
          }}
        >
          Erase everything
        </Action>
        <Small>Scheduled reminders are cancelled too.</Small>
      </View>
    </Screen>
  )
}
