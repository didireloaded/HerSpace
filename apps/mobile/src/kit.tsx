// Shared primitives from the UI Implementation Mandate (section 04). Every screen builds from these,
// so the wash, the white surfaces and the violet controls stay identical across modules.
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs'
import { type ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, Defs, LinearGradient, Mask, RadialGradient, Rect, Stop } from 'react-native-svg'
import { Icon, type IconName } from './icons'
import { dateLabel, readDate } from './model'
import { gutter, radius, space, type, usePalette } from './theme'

// One quiet wash behind every screen: peach upper-left, blush upper-right, lavender below.
export function Canvas() {
  const p = usePalette()
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: p.canvas }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="wash" x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor={p.canvasTop} />
            <Stop offset="0.45" stopColor={p.canvasBlush} />
            <Stop offset="1" stopColor={p.canvasBottom} />
          </LinearGradient>
          <RadialGradient id="blush" cx="100" cy="0" r="70" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={p.canvasBlush} stopOpacity="0.9" />
            <Stop offset="1" stopColor={p.canvasBlush} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#wash)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#blush)" />
      </Svg>
    </View>
  )
}

// Screens that draw their own header scroll under the status bar. This strip repeats the top of the
// wash behind the clock and fades out below it, so scrolled content never collides with the status bar.
export function StatusScrim() {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const height = insets.top + space.m
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height }}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="scrimTone" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={p.canvasTop} />
            <Stop offset="1" stopColor={p.canvasBlush} />
          </LinearGradient>
          <LinearGradient id="scrimFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity="1" />
            <Stop offset="0.7" stopColor="#fff" stopOpacity="0.92" />
            <Stop offset="1" stopColor="#fff" stopOpacity="0" />
          </LinearGradient>
          <Mask id="scrimMask">
            <Rect x="0" y="0" width="100" height="100" fill="url(#scrimFade)" />
          </Mask>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#scrimTone)" mask="url(#scrimMask)" />
      </Svg>
    </View>
  )
}

// Tab root screens draw their own header inside the scroll view, under the real status bar.
export function TabScreen({ children, header }: { children: ReactNode; header: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1 }}>
      <Canvas />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + space.m,
          paddingHorizontal: gutter,
          paddingBottom: insets.bottom + navClearance,
          gap: space.xxl,
        }}
      >
        {header}
        {children}
      </ScrollView>
      <StatusScrim />
    </View>
  )
}

export function CircleButton({
  icon,
  label,
  onPress,
  filled,
  size = 48,
}: {
  icon: IconName
  label: string
  onPress: () => void
  filled?: boolean
  size?: number
}) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? (pressed ? p.accentPressed : p.accent) : pressed ? p.fill : p.surface,
      })}
    >
      <Icon name={icon} size={22} color={filled ? p.onAccent : p.ink} strokeWidth={1.9} />
    </Pressable>
  )
}

export function Title({ children }: { children: string }) {
  const p = usePalette()
  return (
    <Text accessibilityRole="header" style={[type.title, { color: p.ink }]}>
      {children}
    </Text>
  )
}

export function Card({ children, style, onPress, label }: { children: ReactNode; style?: ViewStyle; onPress?: () => void; label?: string }) {
  const p = usePalette()
  const base: ViewStyle = { backgroundColor: p.surface, borderRadius: radius.media, padding: space.l }
  if (!onPress) return <View style={[base, style]}>{children}</View>
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [base, style, pressed && { backgroundColor: p.fill }]}
    >
      {children}
    </Pressable>
  )
}

// A single functional ring: numerator over denominator, never a composite score.
export function ProgressRing({ done, total, size = 84 }: { done: number; total: number; size?: number }) {
  const p = usePalette()
  const stroke = 9
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const share = total ? done / total : 0
  const pct = Math.round(share * 100)
  return (
    <View
      accessible
      accessibilityLabel={total ? `${done} of ${total} tasks done, ${pct} percent` : 'No tasks planned'}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={p.sage} strokeWidth={stroke} fill="none" />
        {share > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={p.brand}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c * share} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      <Text style={{ fontSize: pct === 100 ? 18 : 21, lineHeight: 25, fontWeight: '600', color: p.accent, fontVariant: ['tabular-nums'] }}>
        {total ? `${pct}%` : '–'}
      </Text>
      <Text style={[type.small, { color: p.muted, fontSize: 12, lineHeight: 15 }]}>{total ? 'done' : 'none'}</Text>
    </View>
  )
}

export function Bar({ value }: { value: number }) {
  const p = usePalette()
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: p.fill, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, height: 8, borderRadius: 4, backgroundColor: p.brand }} />
    </View>
  )
}

export function DateRail({ days, value, onChange, today }: { days: string[]; value: string; onChange: (day: string) => void; today: string }) {
  const p = usePalette()
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {days.map((d) => {
        const selected = d === value
        return (
          <Pressable
            key={d}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${dateLabel(d)}${d === today ? ', today' : ''}`}
            onPress={() => onChange(d)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 68,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              backgroundColor: selected ? p.accent : pressed ? p.fill : p.surface,
            })}
          >
            <Text style={{ fontSize: 13, lineHeight: 16, color: selected ? p.onAccent : p.muted }}>{dateLabel(d, { weekday: 'short' })}</Text>
            <Text
              style={{
                fontSize: 18,
                lineHeight: 22,
                fontWeight: selected || d === today ? '600' : '400',
                color: selected ? p.onAccent : d === today ? p.accent : p.ink,
                fontVariant: ['tabular-nums'],
              }}
            >
              {readDate(d).getDate()}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function StatusChip({ label, count, selected, onPress }: { label: string; count?: number; selected: boolean; onPress: () => void }) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={count === undefined ? label : `${label}, ${count}`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: space.xl,
        borderRadius: 22,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: selected ? p.accent : pressed ? p.fill : p.surface,
      })}
    >
      <Text style={{ fontSize: 15, fontWeight: '500', color: selected ? p.onAccent : p.ink }}>{label}</Text>
      {count !== undefined ? (
        <Text style={{ fontSize: 15, fontWeight: '500', color: selected ? p.onAccent : p.muted, fontVariant: ['tabular-nums'] }}>{count}</Text>
      ) : null}
    </Pressable>
  )
}

// Completion and opening details are two separate targets, so a tap on the title never ticks a task.
export function TaskRow({
  title,
  meta,
  done,
  onToggle,
  onOpen,
  divider,
}: {
  title: string
  meta?: string
  done: boolean
  onToggle: () => void
  onOpen: () => void
  divider?: boolean
}) {
  const p = usePalette()
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', paddingLeft: space.xs }, divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.line }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`${done ? 'Mark not done' : 'Mark done'}: ${title}`}
        onPress={onToggle}
        style={{ width: 48, height: 64, alignItems: 'center', justifyContent: 'center' }}
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            borderWidth: 1.5,
            alignItems: 'center',
            justifyContent: 'center',
            borderColor: done ? p.accent : p.check,
            backgroundColor: done ? p.accent : 'transparent',
          }}
        >
          {done ? <Icon name="check" size={14} color={p.onAccent} strokeWidth={2.4} /> : null}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}${meta ? `, ${meta}` : ''}. Open details`}
        onPress={onOpen}
        style={({ pressed }) => ({ flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingRight: space.l, opacity: pressed ? 0.6 : 1 })}
      >
        <View style={{ flex: 1, gap: 2, paddingVertical: space.s }}>
          <Text style={[type.rowTitle, { color: done ? p.muted : p.ink }, done && { textDecorationLine: 'line-through' }]}>{title}</Text>
          {meta ? <Text style={[type.small, { color: p.muted }]}>{meta}</Text> : null}
        </View>
        <Icon name="right" size={18} color={p.muted} />
      </Pressable>
    </View>
  )
}

export function ScheduleRow({ time, title, meta, onPress }: { time: string; title: string; meta?: string; onPress: () => void }) {
  const p = usePalette()
  const [clock, half] = splitTime(time)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${clock} ${half}, ${title}${meta ? `, ${meta}` : ''}. Open details`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: pressed ? p.fill : p.surface,
        borderRadius: radius.media,
        paddingVertical: space.l,
        paddingLeft: space.l,
        paddingRight: space.l,
        gap: space.l,
      })}
    >
      <View style={{ width: 52 }}>
        <Text style={{ fontSize: 18, lineHeight: 22, fontWeight: '500', color: p.ink, fontVariant: ['tabular-nums'] }}>{clock}</Text>
        <Text style={[type.small, { color: p.muted, fontSize: 12 }]}>{half}</Text>
      </View>
      <View style={{ width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: p.line }} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>{title}</Text>
        {meta ? <Text style={[type.small, { color: p.muted }]}>{meta}</Text> : null}
      </View>
      <Icon name="right" size={18} color={p.muted} />
    </Pressable>
  )
}

// 24-hour "HH:MM" to ["11:00", "AM"].
export function splitTime(time: string): [string, string] {
  const [h = 0, m = 0] = time.split(':').map(Number)
  const half = h < 12 ? 'AM' : 'PM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return [`${hour}:${String(m).padStart(2, '0')}`, half]
}

export function SectionTitle({ title, children }: { title: string; children?: ReactNode }) {
  const p = usePalette()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, marginBottom: space.xs }}>
      <Text accessibilityRole="header" style={[type.section, { color: p.ink, flexShrink: 1 }]}>
        {title}
      </Text>
      {children}
    </View>
  )
}

export function LinkText({ children, onPress }: { children: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text style={{ color: p.accent, fontSize: 15, fontWeight: '600' }}>{children}</Text>
    </Pressable>
  )
}

// Space the floating nav pill takes over scrolling content.
export const navClearance = 68 + space.xl + space.l

const tabIcons: Record<string, IconName> = {
  today: 'home',
  tasks: 'tasks',
  life: 'heart',
  style: 'shirt',
  explore: 'compass',
}

// One floating white pill with five destinations; the selected one fills violet.
export function NavPill({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: insets.bottom + 8,
        minHeight: 68,
        borderRadius: 34,
        backgroundColor: p.surface,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 6,
        shadowColor: '#2A1E3D',
        shadowOpacity: 0.08,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
        elevation: 4,
      }}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index
        const label = descriptors[route.key]?.options.title ?? route.name
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
              if (!focused && !event.defaultPrevented) navigateToTab(route.key)
            }}
            style={{
              flex: 1,
              minHeight: 56,
              borderRadius: 28,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              backgroundColor: focused ? p.accent : 'transparent',
            }}
          >
            <Icon name={tabIcons[route.name] ?? 'home'} size={22} color={focused ? p.onAccent : p.ink} strokeWidth={focused ? 2 : 1.75} />
            <Text numberOfLines={1} style={[type.nav, { color: focused ? p.onAccent : p.ink, fontWeight: focused ? '600' : '500' }]}>
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

// Text choice. Selected shows a check mark as well as the violet fill, so colour is never the only signal.
export function ChoiceChip({
  label,
  selected,
  onPress,
  grow,
  multi,
  inCard,
}: {
  label: string
  selected: boolean
  onPress: () => void
  grow?: boolean
  multi?: boolean
  // Inside a white card the resting chip is tinted; on the canvas it is white.
  inCard?: boolean
}) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: grow ? 1 : undefined,
        minHeight: 44,
        paddingHorizontal: space.l,
        borderRadius: 22,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: selected ? p.accent : pressed ? p.sage : inCard ? p.fill : p.surface,
      })}
    >
      {selected ? <Icon name="check" size={16} color={p.onAccent} strokeWidth={2.4} /> : null}
      <Text style={{ fontSize: 15, fontWeight: '500', color: selected ? p.onAccent : p.ink }}>{label}</Text>
    </Pressable>
  )
}

// A white row that opens another screen: icon, title, optional detail, chevron. Used instead of bare
// text links so every "go somewhere" control has the same visual weight and a 64pt target.
export function LinkRow({ icon, title, subtitle, onPress }: { icon: IconName; title: string; subtitle?: string; onPress: () => void }) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.m,
        minHeight: 64,
        paddingHorizontal: space.l,
        borderRadius: 24,
        backgroundColor: pressed ? p.fill : p.surface,
      })}
    >
      <Icon name={icon} size={20} color={p.accent} />
      <View style={{ flex: 1, gap: 2, paddingVertical: space.m }}>
        <Text numberOfLines={2} style={[type.rowTitle, { color: p.ink }]}>
          {title}
        </Text>
        {subtitle ? <Text style={[type.small, { color: p.muted }]}>{subtitle}</Text> : null}
      </View>
      <Icon name="right" size={18} color={p.muted} />
    </Pressable>
  )
}

// Day number over short month: the one date mark for every chronological list (journal, trips, history).
// Min sizes, not fixed ones, so larger text grows the badge instead of clipping it.
export function DateBadge({ date, past }: { date: string; past?: boolean }) {
  const p = usePalette()
  return (
    <View
      style={{ minWidth: 52, minHeight: 56, paddingVertical: 6, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: past ? p.fill : p.sage }}
    >
      <Text style={{ fontSize: 20, lineHeight: 24, fontWeight: '600', color: past ? p.muted : p.accent, fontVariant: ['tabular-nums'] }}>
        {readDate(date).getDate()}
      </Text>
      <Text style={{ fontSize: 12, lineHeight: 15, color: p.muted }}>{dateLabel(date, { month: 'short' })}</Text>
    </View>
  )
}

// A read-only label pill for tags, moods and attachments. It is not a button.
export function Tag({ icon, label }: { icon?: IconName; label: string }) {
  const p = usePalette()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: p.fill }}>
      {icon ? <Icon name={icon} size={13} color={p.muted} /> : null}
      <Text style={{ fontSize: 13, lineHeight: 17, fontWeight: '500', color: p.ink }}>{label}</Text>
    </View>
  )
}
