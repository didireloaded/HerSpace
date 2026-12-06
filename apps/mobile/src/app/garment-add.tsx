import { router } from 'expo-router'
import { useState } from 'react'
import { deniedText, pickImage } from '@/media'
import { Body, FormError, ListGroup, Notice, PrivacyNote, Row, Screen } from '@/ui'

// W02 Add clothing. Camera or photo access is asked for only when you choose that option.
export default function GarmentAdd() {
  const [error, setError] = useState('')
  async function choose(source: 'camera' | 'library') {
    setError('')
    try {
      const result = await pickImage(source)
      if (result.state === 'denied') setError(deniedText(source))
      if (result.state === 'picked') router.replace({ pathname: '/garment-review', params: { uri: result.uri } })
    } catch {
      setError('Couldn’t open that photo. Try another one, or add the item without a photo.')
    }
  }
  return (
    <Screen>
      <Body muted>Add something you own. A photo helps you recognise it in outfits, but it’s optional.</Body>
      <ListGroup boxed>
        <Row icon="camera" title="Take a photo" subtitle="Lay the piece flat in good light" onPress={() => void choose('camera')} />
        <Row icon="image" title="Choose from your photos" subtitle="Pick one picture" onPress={() => void choose('library')} />
        <Row icon="edit" tone="stone" title="Add without a photo" subtitle="Enter the details by hand" onPress={() => router.replace('/garment')} />
      </ListGroup>
      <FormError message={error} />
      <Notice icon="sparkle" title="Background removal isn’t available yet">
        Photos are kept as you take them. Nothing is uploaded.
      </Notice>
      <PrivacyNote>Photos stay on this phone.</PrivacyNote>
    </Screen>
  )
}
