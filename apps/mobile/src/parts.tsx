import { Image } from 'expo-image'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from './icons'
import {
  availabilityLabels,
  categoryTones,
  relativeDay,
  taskDoneOn,
  type Layer,
  dateKey,
  dateLabel,
  planIcons,
  planTones,
  plansOn,
  readDate,
  type Garment,
  type Outfit,
  type Plan,
  type Task,
} from './model'
import { radius, space, toneColors, type, usePalette } from './theme'
import { Action, Checkbox, Empty, EmptyLine, IconTile, SectionHead } from './ui'

export function Agenda({
  plans,
  onPlan,
  emptyText = 'New events and routines will show up here.',
  compact,
}: {
  plans: Plan[]
  onPlan: (plan: Plan) => void
  emptyText?: string
  compact?: boolean
}) {
  const p = usePalette()
  if (!plans.length) return compact ? <EmptyLine>{emptyText}</EmptyLine> : <Empty icon="calendar" title="Nothing planned" text={emptyText} />
  return (
    <View>
      {plans.map((plan, index) => {
        const last = index === plans.length - 1
        const time = plan.kind === 'routine' && plan.time >= '18:00' ? 'Evening' : plan.time
        return (
          <View key={plan.id} style={styles.agendaLine}>
            <Text style={[styles.agendaTime, { color: p.muted }]}>{time}</Text>
            <View style={styles.timeline} aria-hidden>
              <View
                style={[
                  styles.timelineRail,
                  { backgroundColor: p.line, top: index === 0 ? '50%' : 0, bottom: last ? '50%' : 0 },
                ]}
              />
              <View style={[styles.timelineDot, { backgroundColor: p.accent, borderColor: p.canvas }]} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${plan.title}, ${time}${plan.location ? `, ${plan.location}` : ''}`}
              onPress={() => onPlan(plan)}
              style={({ pressed }) => [
                styles.agendaEvent,
                { borderBottomColor: last ? 'transparent' : p.line },
                pressed && { backgroundColor: p.fill },
              ]}
            >
              <IconTile icon={planIcons[plan.kind]} tone={planTones[plan.kind]} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[type.rowTitle, { color: p.ink }]}>{plan.title}</Text>
                <Text style={[type.small, { color: p.muted }]}>
                  {plan.location ||
                    (plan.kind === 'routine'
                      ? 'Routine'
                      : plan.kind === 'appointment'
                        ? 'Appointment'
                        : 'Personal event')}
                </Text>
              </View>
              <Icon name="right" size={17} color={p.muted} />
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

export function TaskList({
  tasks,
  day,
  onToggle,
  onEdit,
  emptyTitle = 'No tasks yet',
  emptyText = 'Add a task when you have something to do.',
  compact,
}: {
  tasks: Task[]
  day: string
  onToggle: (task: Task) => void
  onEdit: (task: Task) => void
  emptyTitle?: string
  emptyText?: string
  compact?: boolean
}) {
  const p = usePalette()
  if (!tasks.length) return compact ? <EmptyLine>{emptyTitle}</EmptyLine> : <Empty icon="tasks" title={emptyTitle} text={emptyText} />
  return (
    <View style={[styles.taskList, { backgroundColor: p.surface, borderColor: p.line }]}>
      {tasks.map((task, index) => {
        const done = taskDoneOn(task, day)
        const detail = [
          task.repeat !== 'none' ? repeatLabels[task.repeat] : '',
          task.repeat === 'none' && task.due ? `Due ${relativeDay(task.due)}` : '',
          task.priority === 'high' ? 'High priority' : '',
        ]
          .filter(Boolean)
          .join(' · ')
        return (
          <View
            key={task.id}
            style={[styles.taskRow, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.line }]}
          >
            <Checkbox checked={done} label={`${done ? 'Mark not done' : 'Complete'} ${task.title}`} onPress={() => onToggle(task)} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${task.title}${detail ? `, ${detail}` : ''}`}
              onPress={() => onEdit(task)}
              style={styles.taskName}
            >
              <View style={{ flex: 1, paddingVertical: 6 }}>
                <Text
                  style={[type.body, { color: done ? p.muted : p.ink }, done && { textDecorationLine: 'line-through' }]}
                >
                  {task.title}
                </Text>
                {detail ? (
                  <Text style={[type.small, { color: task.priority === 'high' && !done ? p.danger : p.muted }]}>{detail}</Text>
                ) : null}
              </View>
              {task.repeat !== 'none' && <Icon name="repeat" size={15} color={p.muted} />}
              <Icon name="right" size={16} color={p.muted} />
            </Pressable>
          </View>
        )
      })}
    </View>
  )
}

export const repeatLabels = { none: 'Once', daily: 'Every day', weekly: 'Every week', monthly: 'Every month' } as const

export function GarmentArt({ item, size = 48 }: { item: Garment; size?: number }) {
  const p = usePalette()
  const fg = toneColors(p, categoryTones[item.category]).fg
  if (item.photo)
    return (
      <Image
        source={{ uri: item.photo }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessibilityIgnoresInvertColors
      />
    )
  return <Icon name={item.category === 'Bags' ? 'bag' : 'shirt'} size={size} color={fg} />
}

export function GarmentTile({
  item,
  onPress,
  selected,
}: {
  item: Garment
  onPress: () => void
  selected?: boolean
}) {
  const p = usePalette()
  const bg = toneColors(p, categoryTones[item.category]).bg
  return (
    <Pressable
      accessibilityRole={selected === undefined ? 'button' : 'checkbox'}
      accessibilityState={selected === undefined ? undefined : { checked: selected }}
      accessibilityLabel={`${item.name}, ${item.category}${item.favorite ? ', favourite' : ''}${item.status !== 'available' ? `, ${availabilityLabels[item.status]}` : ''}`}
      onPress={onPress}
      style={({ pressed }) => [styles.garmentTile, { opacity: pressed ? 0.8 : 1 }]}
    >
      <View
        style={[
          styles.garmentMedia,
          { backgroundColor: bg },
          selected && { borderWidth: 2, borderColor: p.accent },
        ]}
      >
        <GarmentArt item={item} />
        {item.status !== 'available' && (
          <View style={[styles.badge, { backgroundColor: p.surface }]}>
            <Text style={{ color: p.ink, fontSize: 12, fontWeight: '600' }}>{availabilityLabels[item.status]}</Text>
          </View>
        )}
        {(item.favorite || selected) && (
          <View style={[styles.indicator, { backgroundColor: p.surface }]}>
            <Icon name={selected ? 'check' : 'heart'} size={16} color={p.accent} />
          </View>
        )}
      </View>
      <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink, marginTop: 8 }]}>
        {item.name}
      </Text>
      <Text style={[type.small, { color: p.muted }]}>{item.category}</Text>
    </Pressable>
  )
}

export function GarmentGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>
}

export function TodayLook({
  look,
  garments,
  onOpen,
  more = 0,
}: {
  look?: Outfit
  garments: Garment[]
  onOpen: () => void
  more?: number
}) {
  const p = usePalette()
  const items = look?.items.flatMap((id) => garments.find((g) => g.id === id) ?? []) ?? []
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={look ? `Today’s look, ${look.name}. Open outfit` : 'Plan a look. Open outfit calendar'}
      onPress={onOpen}
      style={({ pressed }) => [
        styles.card,
        { borderColor: p.line, backgroundColor: pressed ? p.fill : p.surface, minHeight: 92 },
      ]}
    >
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {items.length ? (
          items.slice(0, 2).map((item) => (
            <View
              key={item.id}
              style={[styles.swatch, { backgroundColor: toneColors(p, categoryTones[item.category]).bg }]}
            >
              <GarmentArt item={item} size={30} />
            </View>
          ))
        ) : (
          <View style={[styles.swatch, { backgroundColor: p.sage }]}>
            <Icon name="shirt" size={30} color={p.accent} />
          </View>
        )}
      </View>
      <View style={{ flex: 1, gap: 3, paddingLeft: space.xs }}>
        <Text style={[type.small, { color: p.muted, fontWeight: '500' }]}>Today’s look</Text>
        <Text style={[type.rowTitle, { color: p.ink }]}>
          {look?.name ?? 'Plan a look'}
          {more > 0 ? <Text style={{ color: p.muted, fontWeight: '400' }}>{` and ${more} more`}</Text> : null}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <Text style={{ color: p.accent, fontWeight: '600', fontSize: 13 }}>{look ? 'Open outfit' : 'Outfit calendar'}</Text>
          <Icon name="right" size={15} color={p.accent} />
        </View>
      </View>
    </Pressable>
  )
}

export function JournalCard({ onWrite }: { onWrite: () => void }) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Write a private journal note"
      onPress={onWrite}
      style={({ pressed }) => [
        styles.card,
        { borderColor: p.line, backgroundColor: pressed ? p.fill : p.surface },
      ]}
    >
      <IconTile icon="journal" tone="stone" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>Take a moment</Text>
        <Text style={[type.small, { color: p.muted }]}>Write a note just for you.</Text>
      </View>
      <Icon name="right" size={17} color={p.muted} />
    </Pressable>
  )
}

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function MonthCalendar({
  plans,
  day,
  onDay,
  onPlan,
  onAdd,
}: {
  plans: Plan[]
  day: string
  onDay: (day: string) => void
  onPlan: (plan: Plan) => void
  onAdd: () => void
}) {
  const p = usePalette()
  const [month, setMonth] = useState(() => {
    const d = readDate(day)
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const y = month.getFullYear()
  const m = month.getMonth()
  const first = (month.getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const cells: (string | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => dateKey(new Date(y, m, i + 1))),
  ]
  while (cells.length % 7) cells.push(null)
  const marked = new Set(plans.map((plan) => plan.date))
  const today = dateKey(new Date())
  return (
    <View style={{ gap: space.xxl }}>
      <View style={[styles.month, { backgroundColor: p.surface, borderColor: p.line }]}>
        <SectionHead
          title={new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(month)}
        >
          <View style={{ flexDirection: 'row' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              onPress={() => setMonth(new Date(y, m - 1, 1))}
              style={styles.monthButton}
            >
              <Icon name="left" color={p.accent} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              onPress={() => setMonth(new Date(y, m + 1, 1))}
              style={styles.monthButton}
            >
              <Icon name="right" color={p.accent} />
            </Pressable>
          </View>
        </SectionHead>
        <View style={styles.week}>
          {weekdays.map((name) => (
            <Text key={name} style={[styles.weekday, { color: p.muted }]}>
              {name}
            </Text>
          ))}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, row) => (
          <View key={row} style={styles.week}>
            {cells.slice(row * 7, row * 7 + 7).map((date, i) => {
              if (!date) return <View key={`b${row}-${i}`} style={styles.dayCell} />
              const selected = date === day
              const has = marked.has(date)
              const color = selected ? p.onAccent : p.ink
              return (
                <Pressable
                  key={date}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${dateLabel(date)}${has ? ', has plans' : ''}${date === today ? ', today' : ''}`}
                  onPress={() => onDay(date)}
                  style={[styles.dayCell, styles.day, selected && { backgroundColor: p.accent }]}
                >
                  <Text
                    style={{
                      color,
                      fontSize: 15,
                      fontVariant: ['tabular-nums'],
                      fontWeight: date === today ? '700' : '400',
                    }}
                  >
                    {Number(date.slice(8))}
                  </Text>
                  {has && <View style={[styles.dayDot, { backgroundColor: color }]} />}
                </Pressable>
              )
            })}
          </View>
        ))}
      </View>
      <View>
        <SectionHead title={dateLabel(day)} />
        <Agenda plans={plansOn(plans, day)} onPlan={onPlan} emptyText="Nothing on this day yet." />
        <Action icon="plus" onPress={onAdd} style={{ marginTop: space.l }}>
          New event
        </Action>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  agendaLine: { flexDirection: 'row', minHeight: 68, gap: space.s },
  agendaTime: { width: 52, alignSelf: 'center', fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  timeline: { width: 14, alignItems: 'center', justifyContent: 'center' },
  timelineRail: { position: 'absolute', width: StyleSheet.hairlineWidth * 2 },
  timelineDot: { width: 15, height: 15, borderRadius: 8, borderWidth: 4 },
  agendaEvent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  taskList: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  taskRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingRight: space.m },
  taskName: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.s },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m, rowGap: space.l },
  garmentTile: { width: '47%', flexGrow: 1, maxWidth: '50%' },
  garmentMedia: {
    aspectRatio: 1.12,
    borderRadius: radius.media,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: { position: 'absolute', left: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  indicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: { aspectRatio: 1, borderRadius: radius.media, overflow: 'hidden' },
  layer: { position: 'absolute', borderRadius: radius.field, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    padding: space.m,
    minHeight: 64,
  },
  swatch: {
    width: 52,
    height: 52,
    borderRadius: radius.field,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  month: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.media, padding: space.m },
  monthButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, paddingVertical: 6 },
  dayCell: { flex: 1, minHeight: 44 },
  day: { alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  dayDot: { position: 'absolute', bottom: 6, width: 4, height: 4, borderRadius: 2 },
})

// Outfit canvas geometry: positions are fractions of the canvas, so previews scale to any size.
export const tileSize = 0.42

export function defaultLayer(id: string, index: number, count: number): Layer {
  const rows = Math.max(1, Math.ceil(count / 2))
  const col = index % 2
  const row = Math.floor(index / 2)
  const alone = count % 2 === 1 && index === count - 1
  return {
    id,
    x: alone ? 0.5 : col === 0 ? 0.29 : 0.71,
    y: (row + 0.5) / rows,
    scale: rows > 2 ? 0.8 : 1,
    rotation: 0,
  }
}

export function layersFor(outfit: Pick<Outfit, 'items' | 'layout'>) {
  return outfit.items.map(
    (id, index) => outfit.layout.find((l) => l.id === id) ?? defaultLayer(id, index, outfit.items.length),
  )
}

export function OutfitPreview({
  outfit,
  garments,
  label,
}: {
  outfit: Pick<Outfit, 'items' | 'layout' | 'name'>
  garments: Garment[]
  label?: string
}) {
  const p = usePalette()
  const layers = layersFor(outfit)
  // Back-to-front order follows the saved layout order.
  const ordered = [...layers].sort(
    (a, b) => outfit.layout.findIndex((l) => l.id === a.id) - outfit.layout.findIndex((l) => l.id === b.id),
  )
  const names = outfit.items.flatMap((id) => garments.find((g) => g.id === id)?.name ?? []).join(', ')
  return (
    <View
      accessible
      accessibilityLabel={label ?? `${outfit.name}: ${names || 'no items'}`}
      style={[styles.canvas, { backgroundColor: p.fill }]}
    >
      {ordered.map((layer) => {
        const item = garments.find((g) => g.id === layer.id)
        if (!item) return null
        const size = tileSize * layer.scale
        return (
          <View
            key={layer.id}
            style={[
              styles.layer,
              {
                left: `${(layer.x - size / 2) * 100}%`,
                top: `${(layer.y - size / 2) * 100}%`,
                width: `${size * 100}%`,
                height: `${size * 100}%`,
                backgroundColor: toneColors(p, categoryTones[item.category]).bg,
                transform: [{ rotate: `${layer.rotation}deg` }],
              },
            ]}
          >
            <GarmentArt item={item} size={28} />
          </View>
        )
      })}
    </View>
  )
}
