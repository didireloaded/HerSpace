import { useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { deniedText, pickImage } from './media'
import { Action, FieldLabel, FormError, MediaBox, Photo, Small } from './ui'
import { Icon } from './icons'
import { space, usePalette } from './theme'

// Picks one photo. Camera or photo access is asked for only when a button is tapped.
export function PhotoField({
  label,
  value,
  onChange,
  hint = 'Photos stay on this phone.',
  ratio = 1.65,
  empty,
  tone = 'stone',
}: {
  label: string
  value: string
  onChange: (uri: string) => void
  hint?: string
  ratio?: number
  // Shown in the box when there is no photo yet.
  empty?: ReactNode
  tone?: Parameters<typeof MediaBox>[0]['tone']
}) {
  const p = usePalette()
  const [error, setError] = useState('')
  async function choose(source: 'camera' | 'library') {
    setError('')
    try {
      const result = await pickImage(source)
      if (result.state === 'denied') setError(deniedText(source))
      if (result.state === 'picked') onChange(result.uri)
    } catch {
      setError('Couldn’t open the photo. Try another one.')
    }
  }
  return (
    <View style={{ gap: space.s }}>
      <FieldLabel label={label} optional />
      <MediaBox ratio={ratio} tone={value ? 'stone' : tone}>
        {value ? <Photo uri={value} label={label} /> : (empty ?? <Icon name="image" size={36} color={p.muted} />)}
      </MediaBox>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <Action secondary icon="image" style={{ flex: 1 }} onPress={() => void choose('library')}>
          {value ? 'Change' : 'Choose photo'}
        </Action>
        <Action secondary icon="camera" style={{ flex: 1 }} onPress={() => void choose('camera')}>
          Take photo
        </Action>
      </View>
      {value ? (
        <View style={{ alignItems: 'flex-start' }}>
          <Action secondary danger onPress={() => onChange('')}>
            Remove photo
          </Action>
        </View>
      ) : null}
      <FormError message={error} />
      <Small>{hint}</Small>
    </View>
  )
}
