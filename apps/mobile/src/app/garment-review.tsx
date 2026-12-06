import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { editPhoto, type Edit } from '@/media'
import { space } from '@/theme'
import { Action, Choices, FormError, MediaBox, NotFoundState, Photo, Screen, Small, SwitchField } from '@/ui'

const crops = ['original', 'square', 'portrait'] as const
const cropLabels = { original: 'As taken', square: 'Square', portrait: 'Portrait 3:4' }

// W03 Review and crop. Edits are applied once, when you tap Use photo.
export default function GarmentReview() {
  const { uri } = useLocalSearchParams<{ uri?: string }>()
  const [edit, setEdit] = useState<Edit>({ rotate: 0, crop: 'square' })
  const [keepOriginal, setKeepOriginal] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  if (!uri)
    return (
      <Screen>
        <NotFoundState what="photo" onBack={goBack} />
      </Screen>
    )
  const ratio = edit.crop === 'square' ? 1 : edit.crop === 'portrait' ? 3 / 4 : 1.2

  async function use(skipEdits = false) {
    setPending(true)
    setError('')
    try {
      const photo = skipEdits ? uri! : await editPhoto(uri!, edit)
      router.replace({ pathname: '/garment', params: { photo, original: keepOriginal ? uri : '' } })
    } catch {
      setError('This photo couldn’t be edited. You can use it as it is, or choose another.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Screen>
      <MediaBox ratio={ratio} tone="stone">
        <View style={{ width: '100%', height: '100%', transform: [{ rotate: `${edit.rotate}deg` }] }}>
          <Photo uri={uri} label="Clothing photo preview" />
        </View>
      </MediaBox>
      <View style={{ flexDirection: 'row', gap: space.s }}>
        <Action secondary icon="rotateLeft" style={{ flex: 1 }} onPress={() => setEdit((e) => ({ ...e, rotate: (e.rotate + 270) % 360 }))}>
          Rotate left
        </Action>
        <Action secondary icon="rotateRight" style={{ flex: 1 }} onPress={() => setEdit((e) => ({ ...e, rotate: (e.rotate + 90) % 360 }))}>
          Rotate right
        </Action>
      </View>
      <Choices label="Crop" options={crops} labels={cropLabels} value={edit.crop} onChange={(crop) => setEdit((e) => ({ ...e, crop }))} />
      <Small>Crops keep the centre of the photo.</Small>
      <SwitchField
        label="Also keep the original"
        detail="Saves the uncropped photo privately on this phone as well."
        value={keepOriginal}
        onChange={setKeepOriginal}
      />
      <FormError message={error} />
      <Action pending={pending} onPress={() => void use()}>
        Use photo
      </Action>
      {error ? (
        <Action secondary onPress={() => void use(true)}>
          Use it without edits
        </Action>
      ) : null}
    </Screen>
  )
}
