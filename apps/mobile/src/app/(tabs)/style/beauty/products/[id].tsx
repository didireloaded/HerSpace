import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, stripMeta } from '@/hooks'
import { expiryText, longDate } from '@/model'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Body, FormError, ListGroup, MediaBox, NotFoundState, Photo, Row, Screen, SectionHead, Small } from '@/ui'

// B06 Product detail
export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { products, routines, save, notify } = useStore()
  const [error, setError] = useState('')
  const product = products.find((p) => p.id === id)
  if (!product)
    return (
      <Screen>
        <NotFoundState what="product" onBack={goBack} />
      </Screen>
    )
  const linked = routines.filter((r) => r.steps.some((s) => s.productId === product.id))
  const setStatus = (status: 'active' | 'finished' | 'archived', message: string) =>
    save('product', { ...stripMeta(product), status }, product.id)
      .then(() => notify(message))
      .catch((cause) => setError(errorText(cause)))
  return (
    <Screen>
      <Stack.Screen options={{ title: product.name }} />
      {product.photo ? (
        <MediaBox tone="lilac">
          <Photo uri={product.photo} label={product.name} />
        </MediaBox>
      ) : null}
      <View style={{ gap: space.xs }}>
        <Body>{[product.brand, product.kind].filter(Boolean).join(' · ') || product.name}</Body>
        {product.shade || product.finish ? <Small>{[product.shade, product.finish].filter(Boolean).join(' · ')}</Small> : null}
        {product.opened ? <Small>{`Opened ${longDate(product.opened)}`}</Small> : null}
        <Small>{expiryText(product)}</Small>
        {product.notes ? <Body muted>{product.notes}</Body> : null}
      </View>
      <FormError message={error} />
      <View style={{ gap: space.s }}>
        <Action icon="edit" onPress={() => router.push({ pathname: '/product', params: { id: product.id } })}>
          Edit
        </Action>
        {product.status === 'active' ? (
          <View style={{ flexDirection: 'row', gap: space.s }}>
            <Action secondary icon="check" style={{ flex: 1 }} onPress={() => void setStatus('finished', 'Marked finished')}>
              Finished
            </Action>
            <Action secondary icon="archive" style={{ flex: 1 }} onPress={() => void setStatus('archived', 'Archived')}>
              Archive
            </Action>
          </View>
        ) : (
          <Action secondary onPress={() => void setStatus('active', 'Back on your shelf')}>
            Put back on shelf
          </Action>
        )}
      </View>
      {linked.length > 0 && (
        <View>
          <SectionHead title="Used in" />
          <ListGroup>
            {linked.map((r) => (
              <Row key={r.id} icon="sparkle" tone="lilac" title={r.name} onPress={() => router.push({ pathname: '/routine', params: { id: r.id } })} />
            ))}
          </ListGroup>
        </View>
      )}
      <Small>If a product irritates your skin, stop using it and ask a pharmacist or doctor.</Small>
    </Screen>
  )
}
