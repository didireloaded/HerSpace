import { formatMoney, type CurrencyCode } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { openOccasions, stateOf, VENDOR } from '@/features/vendors'
import { StatusChip, Tag } from '@/kit'
import { peopleOf } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small } from '@/ui'

// EVENT-10 vendor list. Her own notes only: no booking, messaging, ratings or recommendations.
export default function Vendors() {
  const p = usePalette()
  const { status, reload, people, projects } = useStore()
  const [occasion, setOccasion] = useState('')
  const [service, setService] = useState('')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Vendors' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Vendors' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const all = peopleOf(people, VENDOR)
  const occasions = openOccasions(projects)
  const usedOccasions = occasions.filter((o) => all.some((v) => v.fields.refId === o.id))
  const services = [...new Set(all.map((v) => v.relation.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const list = all
    .filter((v) => (!occasion || v.fields.refId === occasion) && (!service || v.relation.trim() === service))
    .sort((a, b) => a.name.localeCompare(b.name))
  const titleOf = (id: string) => projects.find((o) => o.id === id)?.title

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Vendors' }} />
      <Action icon="plus" onPress={() => router.push('/life/events/vendors/edit' as Href)}>
        Add vendor
      </Action>

      {usedOccasions.length > 0 ? (
        <FilterRow label="Occasion">
          <StatusChip label="All" selected={!occasion} onPress={() => setOccasion('')} />
          {usedOccasions.map((o) => (
            <StatusChip key={o.id} label={o.title || 'Untitled occasion'} selected={occasion === o.id} onPress={() => setOccasion(occasion === o.id ? '' : o.id)} />
          ))}
        </FilterRow>
      ) : null}
      {services.length > 0 ? (
        <FilterRow label="Service">
          <StatusChip label="All" selected={!service} onPress={() => setService('')} />
          {services.map((s) => (
            <StatusChip key={s} label={s} selected={service === s} onPress={() => setService(service === s ? '' : s)} />
          ))}
        </FilterRow>
      ) : null}

      {list.length ? (
        <ListGroup>
          {list.map((v) => {
            const st = stateOf(v)
            const minor = Number(v.fields.quoteMinor)
            const quote = v.fields.quoteMinor && Number.isInteger(minor) ? formatMoney({ amountMinor: minor, currency: (v.fields.currency || 'NAD') as CurrencyCode }) : ''
            const occ = v.fields.refId ? titleOf(v.fields.refId) : ''
            return (
              <Row
                key={v.id}
                icon="bag"
                title={v.name || 'Untitled vendor'}
                subtitle={[v.relation, occ, quote ? `Quote ${quote}` : ''].filter(Boolean).join(' · ') || 'No service entered'}
                right={st ? <Tag label={st} /> : undefined}
                onPress={() => router.push(`/life/events/vendors/edit?id=${v.id}` as Href)}
              />
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'No vendors match' : 'No vendors yet'}</Text>
          <Small>
            {all.length
              ? 'Change or clear the filters to see the rest.'
              : 'Add the caterers, venues and others you are talking to. Nothing is filled in for you.'}
          </Small>
        </View>
      )}
      <PrivacyNote>Notes stay on this phone. Nothing is sent to a vendor.</PrivacyNote>
    </Screen>
  )
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  const p = usePalette()
  return (
    <View style={{ gap: space.xs }}>
      <Text style={[type.small, { color: p.muted }]}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
        {children}
      </ScrollView>
    </View>
  )
}
