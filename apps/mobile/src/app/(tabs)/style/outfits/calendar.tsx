import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { addDays, dateKey, dateLabel, isDateKey, readDate, todayKey } from '@/model'
import { unavailable } from '@/outfits'
import { SpaceOff } from '@/space-off'
import { useStore } from '@/store'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Empty, IconButton, ListGroup, Row, Screen, SectionHead } from '@/ui'

// W10 Outfit calendar: one or more looks per day.
export default function OutfitCalendar() {
  const params = useLocalSearchParams<{ day?: string }>()
  const p = usePalette()
  const { outfitPlans, outfits, garments, plans, profile } = useStore()
  const [day, setDay] = useState(params.day && isDateKey(params.day) ? params.day : todayKey())
  const [weekStart, setWeekStart] = useState(() => {
    const d = readDate(day)
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    return dateKey(d)
  })
  if (!profile.spaces.wardrobe) return <SpaceOff title="Outfit calendar" space="Wardrobe" />
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const onDay = outfitPlans.filter((o) => o.date === day)
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton icon="left" label="Previous week" onPress={() => setWeekStart(addDays(weekStart, -7))} />
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {week.map((d) => {
            const selected = d === day
            const count = outfitPlans.filter((o) => o.date === d).length
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${dateLabel(d)}${count ? `, ${count} planned` : ''}`}
                onPress={() => setDay(d)}
                style={{ flex: 1, alignItems: 'center', paddingVertical: space.s, minHeight: 56, borderRadius: radius.field, backgroundColor: selected ? p.accent : 'transparent' }}
              >
                <Text style={{ fontSize: 12, color: selected ? p.onAccent : p.muted }}>{dateLabel(d, { weekday: 'narrow' })}</Text>
                <Text style={{ fontSize: 16, fontWeight: '600', color: selected ? p.onAccent : p.ink, fontVariant: ['tabular-nums'] }}>{Number(d.slice(8))}</Text>
                {count > 0 && <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 2, backgroundColor: selected ? p.onAccent : p.accent }} />}
              </Pressable>
            )
          })}
        </View>
        <IconButton icon="right" label="Next week" onPress={() => setWeekStart(addDays(weekStart, 7))} />
      </View>
      <View>
        <SectionHead title={dateLabel(day)} />
        {onDay.length ? (
          <ListGroup>
            {onDay.map((plan) => {
              const outfit = outfits.find((o) => o.id === plan.outfitId)
              const event = plans.find((e) => e.id === plan.planId)
              const away = outfit ? unavailable(outfit, garments) : []
              return (
                <Row
                  key={plan.id}
                  icon="layers"
                  title={outfit?.name ?? 'Outfit removed'}
                  subtitle={[event ? `For ${event.title}` : '', plan.note, away.length ? `${away.length} not available` : ''].filter(Boolean).join(' · ') || undefined}
                  onPress={() => router.push({ pathname: '/outfit-plan', params: { id: plan.id } })}
                  right={away.length ? <Icon name="alert" size={18} color={p.danger} /> : undefined}
                />
              )
            })}
          </ListGroup>
        ) : (
          <Empty icon="calendar" title="No look planned" text="Choose an outfit for this day. You can plan more than one." />
        )}
      </View>
      <Action icon="plus" onPress={() => router.push({ pathname: '/outfit-plan', params: { day } })}>
        Choose outfit
      </Action>
      <Text style={[type.small, { color: p.muted }]}>Planned looks show on Today for that day.</Text>
    </Screen>
  )
}
