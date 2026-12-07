import { router, Stack, type Href } from 'expo-router'
import { useMemo, useState } from 'react'
import { Linking, Pressable, ScrollView, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { peopleOf, type Person } from '@/model'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Chip, ErrorState, ListGroup, LoadingState, Row, Screen, SearchField, Small } from '@/ui'

// BIZ-09 Supplier directory. Suppliers she saved herself. No ratings, comparisons, prices, ordering or messaging.
export default function Suppliers() {
  const p = usePalette()
  const { status, reload, people } = useStore()
  const [query, setQuery] = useState('')
  const [supplies, setSupplies] = useState('')

  const suppliers = useMemo(() => peopleOf(people, 'supplier').slice().sort((a, b) => a.name.localeCompare(b.name)), [people])
  const kinds = useMemo(() => {
    const seen = new Map<string, string>()
    for (const s of suppliers) {
      const v = s.relation.trim()
      if (v && !seen.has(v.toLowerCase())) seen.set(v.toLowerCase(), v)
    }
    return [...seen.values()].sort((a, b) => a.localeCompare(b))
  }, [suppliers])

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Suppliers' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Suppliers' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const q = query.trim().toLowerCase()
  const shown = suppliers.filter(
    (s) =>
      (!supplies || s.relation.trim().toLowerCase() === supplies.toLowerCase()) &&
      (!q || s.name.toLowerCase().includes(q) || s.relation.toLowerCase().includes(q)),
  )

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Suppliers' }} />
      {suppliers.length ? <SearchField value={query} onChangeText={setQuery} placeholder="Search name or what they supply" /> : null}
      {kinds.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
          <Chip label="All" selected={!supplies} onPress={() => setSupplies('')} />
          {kinds.map((k) => (
            <Chip key={k} label={k} selected={supplies.toLowerCase() === k.toLowerCase()} onPress={() => setSupplies(supplies.toLowerCase() === k.toLowerCase() ? '' : k)} />
          ))}
        </ScrollView>
      ) : null}

      <Action icon="plus" onPress={() => router.push('/life/business/suppliers/edit' as Href)}>
        Add supplier
      </Action>

      {shown.length ? (
        <ListGroup>
          {shown.map((s, i) => (
            <Row
              key={s.id}
              first={i === 0}
              icon="user"
              title={s.name || 'Unnamed supplier'}
              subtitle={s.relation.trim() || 'No supply noted'}
              onPress={() => router.push(`/life/business/suppliers/edit?id=${s.id}` as Href)}
              right={phoneOf(s) ? <CallButton name={s.name} phone={phoneOf(s)} /> : undefined}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{suppliers.length ? 'No suppliers match' : 'No suppliers yet'}</Text>
          <Small>
            {suppliers.length
              ? 'Try a different name or clear the filter.'
              : 'Add the businesses and people you buy from, with what they supply and how to reach them. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}

const phoneOf = (s: Person) => (s.fields.phone ?? '').trim()

function CallButton({ name, phone }: { name: string; phone: string }) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Call ${name || 'supplier'}`}
      onPress={() => {
        Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`).catch(() => {})
      }}
      style={({ pressed }) => ({
        minHeight: 44,
        minWidth: 44,
        paddingHorizontal: space.m,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: radius.control,
        backgroundColor: p.fill,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon name="phone" size={16} color={p.accent} />
      <Text style={{ color: p.accent, fontSize: 14, fontWeight: '600' }}>Call</Text>
    </Pressable>
  )
}
