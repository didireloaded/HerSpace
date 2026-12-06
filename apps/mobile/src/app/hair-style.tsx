import { randomUUID } from 'expo-crypto'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Linking, View } from 'react-native'
import { goBack } from '@/hooks'
import { discardPhoto, keepFile } from '@/media'
import { isHttpsUrl } from '@/model'
import { PhotoField } from '@/photo-field'
import { useStore } from '@/store'
import { space } from '@/theme'
import { Action, Field, FormError, FormSheet, Input } from '@/ui'

// B11 save style sheet
export default function HairStyleSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { hairStyles, hairLogs, save, remove, notify } = useStore()
  const style = hairStyles.find((s) => s.id === id)
  const [name, setName] = useState(style?.name ?? '')
  const [photo, setPhoto] = useState(style?.photo ?? '')
  const [link, setLink] = useState(style?.link ?? '')
  const [notes, setNotes] = useState(style?.notes ?? '')
  const [linkError, setLinkError] = useState('')
  const used = style ? hairLogs.filter((l) => l.styleId === style.id).length : 0
  return (
    <>
      <Stack.Screen options={{ title: style ? style.name : 'Save a style' }} />
      <FormSheet
        submit="Save style"
        onSubmit={async () => {
          if (!name.trim()) return 'Give the style a name.'
          if (link.trim() && !isHttpsUrl(link.trim())) return 'Links need to start with https://.'
          if (!photo && !link.trim()) return 'Add a photo or a link so you can find it again.'
          const recordId = style?.id ?? randomUUID()
          const stored = !photo || photo === style?.photo ? photo : keepFile(photo, recordId, 'hair')
          await save('hairStyle', { name: name.trim(), photo: stored, link: link.trim(), notes: notes.trim() }, recordId)
          if (style?.photo && style.photo !== stored) discardPhoto(style.photo)
          goBack()
          notify('Style saved')
        }}
        onDelete={
          style &&
          (async () => {
            if (used) return `This style is in ${used} hair ${used === 1 ? 'log' : 'logs'}. Remove it from them first.`
            await remove('hairStyle', style.id)
            discardPhoto(style.photo)
            goBack()
            notify('Style deleted')
          })
        }
        extra={
          style ? (
            <View style={{ gap: space.s }}>
              <Action secondary icon="plus" onPress={() => router.replace({ pathname: '/hair-log', params: { styleId: style.id } })}>
                Log wearing this style
              </Action>
              {style.link ? (
                <Action secondary icon="link" onPress={() => void Linking.openURL(style.link).catch(() => setLinkError('Couldn’t open that link.'))}>
                  Open link
                </Action>
              ) : null}
              <FormError message={linkError} />
            </View>
          ) : null
        }
      >
        <Field label="Name">
          <Input value={name} onChangeText={setName} maxLength={60} autoFocus={!style} placeholder="Knotless braids" />
        </Field>
        <PhotoField label="Your photo" value={photo} onChange={setPhoto} ratio={1} />
        <Field label="Link" optional>
          <Input value={link} onChangeText={setLink} maxLength={500} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://" />
        </Field>
        <Field label="Notes" optional>
          <Input value={notes} onChangeText={setNotes} maxLength={500} multiline placeholder="Length, stylist, how long it lasted" />
        </Field>
      </FormSheet>
    </>
  )
}
