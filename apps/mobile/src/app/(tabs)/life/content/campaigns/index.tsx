import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { campaignCollection, deliverableCollection, nextDeliverableDate, paymentText, stageLabels, stageOf, stages, type Stage } from '@/features/campaigns'
import { StatusChip } from '@/kit'
import { itemsIn, longDate, todayKey } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, ListGroup, LoadingState, Row, Screen, Small } from '@/ui'

// CONTENT-06, CONTENT-09, CONTENT-10 Brand collaborations, deliverable dates and payment dates. Records typed in by you. Nothing is sent to a brand and no payment is requested or moved.
export default function Campaigns() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [stage, setStage] = useState<Stage | 'all'>('all')

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Brand collaborations' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Brand collaborations' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  const today = todayKey()
  const all = itemsIn(items, campaignCollection).sort((a, b) => a.name.localeCompare(b.name))
  const deliverables = itemsIn(items, deliverableCollection)
  const shown = stage === 'all' ? all : all.filter((c) => stageOf(c) === stage)

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Brand collaborations' }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }}>
        <StatusChip label="All" count={all.length} selected={stage === 'all'} onPress={() => setStage('all')} />
        {stages.map((s) => (
          <StatusChip key={s} label={stageLabels[s]} count={all.filter((c) => stageOf(c) === s).length} selected={stage === s} onPress={() => setStage(s)} />
        ))}
      </ScrollView>

      <Action icon="plus" onPress={() => router.push('/life/content/campaigns/edit' as Href)}>
        Add collaboration
      </Action>

      {shown.length ? (
        <ListGroup>
          {shown.map((c) => {
            const next = nextDeliverableDate(deliverables.filter((d) => d.refId === c.id))
            const pay = paymentText(c, today)
            const parts = [
              stageLabels[stageOf(c)],
              next ? `next deliverable ${longDate(next)}` : 'no open deliverables',
              c.amountMinor !== null ? formatMoney({ amountMinor: c.amountMinor, currency: c.currency }) : '',
              pay,
            ].filter(Boolean)
            return (
              <Row
                key={c.id}
                icon="tag"
                title={c.name || 'Untitled collaboration'}
                subtitle={parts.join(' · ')}
                onPress={() => router.push(`/life/content/campaigns/${c.id}` as Href)}
              />
            )
          })}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>{all.length ? 'Nothing at this stage' : 'No collaborations yet'}</Text>
          <Small>
            {all.length
              ? 'Pick another stage, or add a collaboration.'
              : 'Add a brand, what you agreed, the dates things are due and when payment is due. Nothing is filled in for you, and nothing is sent to the brand.'}
          </Small>
        </View>
      )}
    </Screen>
  )
}
