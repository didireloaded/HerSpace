import { router, Stack } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { stripMeta } from '@/hooks'
import { dateKey, dateLabel, readDate, shortDate, todayKey, type Product } from '@/model'
import { SpaceOff } from '@/space-off'
import { errorText, useStore } from '@/store'
import { radius, space, usePalette } from '@/theme'
import { Icon } from '@/icons'
import { Action, Empty, EmptyLine, ErrorState, ListGroup, LoadingState, Row, Screen, SectionHead, Small } from '@/ui'

// B-08 Empties. "Finished" is the product's own status, so this screen reuses the shelf instead of a second store.
// Only the day you tap "Empty" is recorded. Products finished on the product page have no date here.
const MONTHS = 6

export default function Empties() {
  const { products, emptied, profile, status, reload, save, remove, notify } = useStore()
  const [busy, setBusy] = useState('')
  if (!profile.spaces.routines) return <SpaceOff title="Empties" space="Beauty" />
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Empties' }} />
        <LoadingState />
      </Screen>
    )
  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Empties' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )

  const today = todayKey()
  const latestDate = new Map<string, string>()
  for (const e of emptied) {
    const current = latestDate.get(e.productId)
    if (!current || e.date > current) latestDate.set(e.productId, e.date)
  }
  const inUse = products.filter((p) => p.status === 'active').sort((a, b) => a.name.localeCompare(b.name))
  const usedUp = products
    .filter((p) => p.status === 'finished')
    .sort((a, b) => (latestDate.get(b.id) ?? '').localeCompare(latestDate.get(a.id) ?? ''))
  const months = monthSeries(today, emptied.map((e) => e.date))

  async function markEmpty(product: Product) {
    if (busy) return
    setBusy(product.id)
    try {
      const record = await save('emptied', { productId: product.id, date: today })
      await save('product', { ...stripMeta(product), status: 'finished' }, product.id)
      notify(`${product.name} marked empty`, false, () => void undoEmpty(product, record.id))
    } catch (cause) {
      notify(errorText(cause), true)
    } finally {
      setBusy('')
    }
  }

  async function undoEmpty(product: Product, recordId: string) {
    try {
      await remove('emptied', recordId)
      await save('product', { ...stripMeta(product), status: 'active' }, product.id)
      notify(`${product.name} is back on your shelf`)
    } catch (cause) {
      notify(errorText(cause), true)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Empties' }} />
      <Action icon="plus" onPress={() => router.push('/product')}>
        Add product
      </Action>
      {!products.length ? (
        <Empty icon="droplet" title="No products yet" text="Add a product from your shelf. When you use it up, mark it empty here and the day is recorded." />
      ) : (
        <>
          <View>
            <SectionHead title="Last six months" />
            <MonthBars months={months} />
          </View>
          <View>
            <SectionHead title="In use" />
            {inUse.length ? (
              <ListGroup>
                {inUse.map((p) => (
                  <EmptyRow
                    key={p.id}
                    product={p}
                    busy={busy === p.id}
                    disabled={!!busy}
                    onEmpty={() => void markEmpty(p)}
                  />
                ))}
              </ListGroup>
            ) : (
              <EmptyLine>Nothing in use. Products you finish will show under Used up.</EmptyLine>
            )}
          </View>
          <View>
            <SectionHead title="Used up" />
            {usedUp.length ? (
              <ListGroup>
                {usedUp.map((p) => {
                  const date = latestDate.get(p.id)
                  return (
                    <Row
                      key={p.id}
                      icon="droplet"
                      tone="stone"
                      title={p.name}
                      subtitle={date ? `Emptied ${shortDate(date)}` : 'Finished, date not recorded'}
                      onPress={() => router.push({ pathname: '/style/beauty/products/[id]', params: { id: p.id } })}
                    />
                  )
                })}
              </ListGroup>
            ) : (
              <EmptyLine>Nothing used up yet.</EmptyLine>
            )}
          </View>
        </>
      )}
      <Small>Counts are the empties you marked here. Her Space doesn’t score or judge products.</Small>
    </Screen>
  )
}

// One in-use product with its own "Empty" control beside the row, never inside the tappable area.
function EmptyRow({ product, busy, disabled, onEmpty }: { product: Product; busy: boolean; disabled: boolean; onEmpty: () => void }) {
  const p = usePalette()
  return (
    <Row
      icon="droplet"
      tone="lilac"
      title={product.name}
      subtitle={[product.brand, product.kind].filter(Boolean).join(' · ') || undefined}
      onPress={() => router.push({ pathname: '/style/beauty/products/[id]', params: { id: product.id } })}
      right={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mark ${product.name} as empty today`}
          accessibilityState={{ disabled, busy }}
          disabled={disabled}
          onPress={onEmpty}
          hitSlop={6}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.xs,
            minHeight: 36,
            paddingHorizontal: space.m,
            borderRadius: radius.control,
            backgroundColor: p.accent,
            opacity: disabled && !busy ? 0.5 : pressed ? 0.85 : 1,
          })}
        >
          <Icon name="check" size={16} color={p.onAccent} />
          <Text style={{ color: p.onAccent, fontSize: 14, fontWeight: '600' }}>{busy ? 'Saving' : 'Empty'}</Text>
        </Pressable>
      }
    />
  )
}

type Month = { key: string; label: string; count: number }

// The last months ending in the current one, counted from recorded empties only.
function monthSeries(today: string, dates: string[]): Month[] {
  const now = readDate(today)
  return Array.from({ length: MONTHS }, (_, i) => {
    const first = dateKey(new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1 - i), 1))
    const ym = first.slice(0, 7)
    return {
      key: ym,
      label: dateLabel(first, { month: 'short' }),
      count: dates.filter((d) => d.slice(0, 7) === ym).length,
    }
  })
}

function MonthBars({ months }: { months: Month[] }) {
  const p = usePalette()
  const max = Math.max(1, ...months.map((m) => m.count))
  const summary = months.map((m) => `${m.label} ${m.count}`).join(', ')
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Empties recorded per month: ${summary}`}
      style={{ backgroundColor: p.surface, borderRadius: radius.media, padding: space.l, flexDirection: 'row', alignItems: 'flex-end', gap: space.s, height: 168 }}
    >
      {months.map((m) => (
        <View key={m.key} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: space.xs }}>
          <Small>{m.count ? String(m.count) : ' '}</Small>
          <View
            style={{
              width: '100%',
              maxWidth: 28,
              height: m.count ? Math.max(8, (m.count / max) * 96) : 4,
              borderRadius: radius.control,
              backgroundColor: m.count ? p.accent : p.fill,
            }}
          />
          <Small>{m.label}</Small>
        </View>
      ))}
    </View>
  )
}
