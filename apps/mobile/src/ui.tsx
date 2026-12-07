import DateTimePicker from '@react-native-community/datetimepicker'
import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useState, type ReactElement, type ReactNode } from 'react'
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ImageStyle,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon, type IconName } from './icons'
import { Canvas, navClearance, StatusScrim } from './kit'
import { dateKey, readDate, readTime, timeKey } from './model'
import { Image } from 'expo-image'
import { useSegments } from 'expo-router'
import { useStore } from './store'
import { gutter, radius, space, toneColors, type, usePalette, type Tone } from './theme'

export function Screen({ children, padded = true }: { children: ReactNode; padded?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Canvas />
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: padded ? gutter : 0,
          paddingTop: space.m,
          paddingBottom: navClearance + space.xxl,
          gap: space.xxl,
        }}
      >
        {children}
      </ScrollView>
    </View>
  )
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: object }) {
  const p = usePalette()
  return <Text style={[type.body, { color: muted ? p.muted : p.ink }, style]}>{children}</Text>
}

export function Small({ children, style }: { children: ReactNode; style?: object }) {
  const p = usePalette()
  return <Text style={[type.small, { color: p.muted }, style]}>{children}</Text>
}

export function Section({ children }: { children: ReactNode }) {
  return <View>{children}</View>
}

export function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  const p = usePalette()
  return (
    <View style={styles.sectionHead}>
      <Text accessibilityRole="header" style={[type.section, { color: p.ink, flexShrink: 1 }]}>
        {title}
      </Text>
      {children}
    </View>
  )
}

export function TextAction({
  children,
  onPress,
  icon = 'right',
}: {
  children: string
  onPress: () => void
  icon?: IconName
}) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.textAction, { opacity: pressed ? 0.6 : 1 }]}
    >
      {icon === 'plus' && <Icon name="plus" size={16} color={p.accent} />}
      <Text style={{ color: p.accent, fontSize: 14, fontWeight: '600' }}>{children}</Text>
      {icon !== 'plus' && <Icon name={icon} size={16} color={p.accent} />}
    </Pressable>
  )
}

export function Action({
  children,
  onPress,
  icon,
  secondary,
  danger,
  pending,
  disabled,
  style,
}: {
  children: string
  onPress: () => void
  icon?: IconName
  secondary?: boolean
  danger?: boolean
  pending?: boolean
  disabled?: boolean
  style?: ViewStyle
}) {
  const p = usePalette()
  const fg = secondary ? (danger ? p.danger : p.accent) : p.onAccent
  const off = disabled || pending
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: pending }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        secondary
          ? { backgroundColor: pressed ? p.fill : p.surface, borderColor: 'transparent' }
          : danger
            ? { backgroundColor: p.danger, borderColor: 'transparent', opacity: pressed ? 0.85 : 1 }
            : { backgroundColor: pressed ? p.accentPressed : p.accent, borderColor: 'transparent' },
        { opacity: off ? 0.6 : 1 },
        style,
      ]}
    >
      {pending ? (
        <ActivityIndicator color={fg} />
      ) : (
        icon && <Icon name={icon} size={18} color={fg} />
      )}
      <Text style={{ color: fg, fontSize: 16, fontWeight: '600' }}>
        {pending ? 'Saving…' : children}
      </Text>
    </Pressable>
  )
}

export function IconTile({ icon, tone = 'sage', size = 40 }: { icon: IconName; tone?: Tone; size?: number }) {
  const p = usePalette()
  const c = toneColors(p, tone)
  return (
    // Round, like the tiles and circle buttons in kit.tsx: one icon-container shape across the app.
    <View style={[styles.tile, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.bg }]}>
      <Icon name={icon} size={Math.round(Math.max(20, size * 0.42))} color={c.fg} />
    </View>
  )
}

// White rounded card. `boxed` is kept for older call sites; every group is a card now.
export function ListGroup({ children }: { children: ReactNode; boxed?: boolean }) {
  const p = usePalette()
  return (
    <View
      style={{ backgroundColor: p.surface, borderRadius: radius.media, overflow: 'hidden' }}
    >
      {markFirst(children)}
    </View>
  )
}

// The first visible row in a group drops its top hairline so borders never double.
function markFirst(children: ReactNode) {
  let seen = false
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child
    if (seen) return child
    seen = true
    return cloneElement(child as ReactElement<{ first?: boolean }>, { first: true })
  })
}

export function Row({
  icon,
  title,
  subtitle,
  onPress,
  tone = 'sage',
  first,
  right,
}: {
  icon?: IconName
  title: string
  subtitle?: string
  onPress?: () => void
  tone?: Tone
  first?: boolean
  right?: ReactNode
}) {
  const p = usePalette()
  const content = (
    <>
      {icon && <IconTile icon={icon} tone={tone} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.rowTitle, { color: p.ink }]}>{title}</Text>
        {!!subtitle && <Text style={[type.small, { color: p.muted }]}>{subtitle}</Text>}
      </View>
      {right ?? (onPress && <Icon name="right" size={17} color={p.muted} />)}
    </>
  )
  const border = first
    ? null
    : { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.line }
  if (!onPress) return <View style={[styles.row, border]}>{content}</View>
  // Trailing controls sit beside the tappable area, never inside it, so each stays its own button.
  if (right)
    return (
      <View style={[{ flexDirection: 'row', alignItems: 'center' }, border]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
          onPress={onPress}
          style={({ pressed }) => [styles.row, { flex: 1, paddingRight: space.s }, pressed && { backgroundColor: p.fill }]}
        >
          {icon && <IconTile icon={icon} tone={tone} />}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type.rowTitle, { color: p.ink }]}>{title}</Text>
            {!!subtitle && <Text style={[type.small, { color: p.muted }]}>{subtitle}</Text>}
          </View>
        </Pressable>
        <View style={{ paddingRight: space.l }}>{right}</View>
      </View>
    )
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, border, pressed && { backgroundColor: p.fill }]}
    >
      {content}
    </Pressable>
  )
}

export function Empty({
  icon,
  title,
  text,
  children,
}: {
  icon: IconName
  title: string
  text: string
  children?: ReactNode
}) {
  const p = usePalette()
  return (
    <View style={[styles.empty, { backgroundColor: p.surface }]}>
      <IconTile icon={icon} />
      <Text style={[type.rowTitle, { color: p.ink, marginTop: space.xs }]}>{title}</Text>
      <Text style={{ color: p.muted, fontSize: 14, lineHeight: 20 }}>{text}</Text>
      {children && <View style={{ marginTop: space.xs }}>{children}</View>}
    </View>
  )
}

// A quiet one-line empty state for sections inside a busier screen.
export function EmptyLine({ children }: { children: string }) {
  const p = usePalette()
  return <Text style={[type.body, { color: p.muted, paddingVertical: space.s }]}>{children}</Text>
}

// iOS-style segmented control: switches content in place instead of opening another screen.
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
}) {
  const p = usePalette()
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.segmented, { backgroundColor: p.surface }]}>
      {options.map((o) => {
        const selected = o.value === value
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            hitSlop={{ top: 4, bottom: 4 }}
            style={[
              styles.segment,
              selected && { backgroundColor: p.accent },
            ]}
          >
            <Text numberOfLines={1} style={{ fontSize: 14, lineHeight: 18, fontWeight: '600', color: selected ? p.onAccent : p.ink }}>
              {o.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function PrivacyNote({ children }: { children: string }) {
  const p = usePalette()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, flexShrink: 1 }}>
      <View style={{ paddingTop: 2 }}>
        <Icon name="lock" size={15} color={p.muted} />
      </View>
      <Text style={[type.small, { flex: 1, color: p.muted }]}>{children}</Text>
    </View>
  )
}

export function SearchField({
  value,
  onChangeText,
  placeholder,
  autoFocus,
}: {
  value: string
  onChangeText: (v: string) => void
  placeholder: string
  autoFocus?: boolean
}) {
  const p = usePalette()
  return (
    <View style={[styles.search, { backgroundColor: p.surface, borderColor: p.line }]}>
      <Icon name="search" size={20} color={p.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={p.muted}
        accessibilityLabel={placeholder}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        style={[type.body, { flex: 1, color: p.ink, minHeight: 44 }]}
      />
    </View>
  )
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string
  selected: boolean
  onPress: () => void
}) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: p.accent, borderColor: 'transparent' }
          : { backgroundColor: p.surface, borderColor: p.line },
      ]}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: selected ? p.onAccent : p.ink }}>
        {label}
      </Text>
    </Pressable>
  )
}

export function Checkbox({
  checked,
  onPress,
  label,
}: {
  checked: boolean
  onPress: () => void
  label: string
}) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.checkTarget}
    >
      <View
        style={[
          styles.check,
          checked
            ? { backgroundColor: p.accent, borderColor: p.accent }
            : { borderColor: p.check },
        ]}
      >
        {checked && <Icon name="check" size={14} color={p.onAccent} strokeWidth={2} />}
      </View>
    </Pressable>
  )
}

export function ToggleRow({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  disabled,
  first,
}: {
  icon?: IconName
  title: string
  subtitle?: string
  value: boolean
  onValueChange: (v: boolean) => void
  disabled?: boolean
  first?: boolean
}) {
  const p = usePalette()
  return (
    <Row
      icon={icon}
      title={title}
      subtitle={subtitle}
      first={first}
      right={
        <Switch
          accessibilityLabel={title}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          trackColor={{ true: p.accent, false: p.switchOff }}
          thumbColor="#FFFFFF"
          ios_backgroundColor={p.switchOff}
        />
      }
    />
  )
}

// Forms

export function FieldLabel({ label, optional }: { label: string; optional?: boolean }) {
  const p = usePalette()
  return (
    <Text style={[type.label, { color: p.ink }]}>
      {label}
      {optional && <Text style={{ color: p.muted, fontWeight: '400' }}> (optional)</Text>}
    </Text>
  )
}

// Lets an Input inside a Field announce the field's label, not its placeholder.
const FieldName = createContext<string | undefined>(undefined)

export function Field({ label, optional, children }: { label: string; optional?: boolean; children: ReactNode }) {
  return (
    <View style={{ gap: 6, flex: 1, minWidth: 0 }}>
      <FieldLabel label={label} optional={optional} />
      <FieldName.Provider value={label}>{children}</FieldName.Provider>
    </View>
  )
}

export function Input(props: TextInputProps) {
  const p = usePalette()
  const fieldName = useContext(FieldName)
  return (
    <TextInput
      placeholderTextColor={p.muted}
      accessibilityLabel={fieldName}
      {...props}
      style={[
        styles.input,
        type.body,
        { color: p.ink, backgroundColor: p.surface, borderColor: p.line },
        props.multiline && { minHeight: 132, textAlignVertical: 'top', paddingTop: 10 },
        props.style,
      ]}
    />
  )
}

export function Pair({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: space.m }}>{children}</View>
}

function WebInput({
  kind,
  value,
  onChange,
  label,
}: {
  kind: 'date' | 'time'
  value: string
  onChange: (v: string) => void
  label: string
}) {
  return (
    <Input
      value={value}
      onChangeText={onChange}
      accessibilityLabel={label}
      placeholder={kind === 'date' ? 'YYYY-MM-DD' : 'HH:MM'}
    />
  )
}

export function DateField({
  label,
  value,
  onChange,
  optional,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  optional?: boolean
}) {
  const p = usePalette()
  return (
    <Field label={label} optional={optional}>
      {Platform.OS === 'web' ? (
        <WebInput kind="date" value={value} onChange={onChange} label={label} />
      ) : value ? (
        <View style={styles.pickerRow}>
          <DateTimePicker
            value={readDate(value)}
            mode="date"
            display={Platform.OS === 'ios' ? 'compact' : 'default'}
            accentColor={p.accent}
            onChange={(_, date) => date && onChange(dateKey(date))}
          />
          {optional && <TextAction icon="x" onPress={() => onChange('')}>Clear</TextAction>}
        </View>
      ) : (
        <View style={{ alignItems: 'flex-start' }}>
          <TextAction icon="plus" onPress={() => onChange(dateKey(new Date()))}>
            Add a date
          </TextAction>
        </View>
      )}
    </Field>
  )
}

export function TimeField({
  label,
  value,
  onChange,
  optional,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  optional?: boolean
}) {
  const p = usePalette()
  return (
    <Field label={label} optional={optional}>
      {Platform.OS === 'web' ? (
        <WebInput kind="time" value={value} onChange={onChange} label={label} />
      ) : value ? (
        <View style={styles.pickerRow}>
          <DateTimePicker
            value={readTime(value)}
            mode="time"
            display={Platform.OS === 'ios' ? 'compact' : 'default'}
            accentColor={p.accent}
            onChange={(_, date) => date && onChange(timeKey(date))}
          />
          {optional && (
            <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label}`} onPress={() => onChange('')} style={styles.iconButton}>
              <Icon name="x" size={18} color={p.muted} />
            </Pressable>
          )}
        </View>
      ) : (
        <View style={{ alignItems: 'flex-start' }}>
          <TextAction icon="plus" onPress={() => onChange('18:00')}>
            Add time
          </TextAction>
        </View>
      )}
    </Field>
  )
}

export function FormError({ message }: { message: string }) {
  const p = usePalette()
  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message)
  }, [message])
  if (!message) return null
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
      <Icon name="alert" size={16} color={p.danger} />
      <Text style={{ color: p.danger, fontSize: 14, flex: 1 }}>{message}</Text>
    </View>
  )
}

// Wraps a sheet's fields with submit, inline errors and a two-step remove.
export function FormSheet({
  children,
  submit,
  onSubmit,
  onDelete,
  deleteLabel = 'Remove this item?',
  extra,
  fullScreen,
}: {
  children: ReactNode
  extra?: ReactNode
  // Full-screen forms draw their own header, so the scroll content starts below the status bar.
  fullScreen?: boolean
  submit: string
  onSubmit: () => Promise<string | void>
  onDelete?: () => Promise<string | void>
  deleteLabel?: string
}) {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [confirm, setConfirm] = useState(false)
  // A full-screen form opened inside a tab still has the floating tab bar over its bottom
  // edge, so the action clears it whenever the keyboard is not covering the bar.
  const inTabs = (useSegments() as string[])[0] === '(tabs)'
  const [keyboardUp, setKeyboardUp] = useState(false)
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardUp(true))
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardUp(false))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])
  const clearNav = inTabs ? !keyboardUp : !fullScreen
  // Tab screens keep the native header, so only forms outside the tabs lay out under the status bar themselves.
  const ownHeader = Boolean(fullScreen) && !inTabs
  async function run(action: () => Promise<string | void>) {
    if (pending) return
    setPending(true)
    setError('')
    try {
      setError((await action()) || '')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Couldn’t save. Try again.')
    } finally {
      setPending(false)
    }
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Canvas />
    <ScrollView
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      // Under a transparent native header the scroll view insets itself below the bar.
      contentInsetAdjustmentBehavior={ownHeader ? 'never' : 'automatic'}
      contentContainerStyle={{ padding: gutter, paddingTop: ownHeader ? insets.top + space.m : gutter, paddingBottom: space.xxl, gap: space.l }}
    >
      {children}
      <FormError message={error} />
      {extra}
      {onDelete &&
        (confirm ? (
          <View style={styles.confirm}>
            <Text style={{ color: p.ink, flex: 1, fontSize: 14 }}>{deleteLabel}</Text>
            <Pressable accessibilityRole="button" disabled={pending} onPress={() => setConfirm(false)} style={styles.confirmButton}>
              <Text style={{ color: p.ink, fontWeight: '600' }}>Cancel</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={pending} onPress={() => void run(onDelete)} style={styles.confirmButton}>
              <Text style={{ color: p.danger, fontWeight: '600' }}>Remove</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable accessibilityRole="button" disabled={pending} onPress={() => setConfirm(true)} style={styles.confirmButton}>
            <Text style={{ color: p.danger, fontWeight: '600', fontSize: 15 }}>Remove</Text>
          </Pressable>
        ))}
    </ScrollView>
      {ownHeader ? <StatusScrim /> : null}
      {/* The floating tab bar sits over the bottom of tab screens, so the action has to clear it. */}
      <View style={{ paddingHorizontal: gutter, paddingTop: space.s, paddingBottom: Math.max(insets.bottom, space.l) + (clearNav ? navClearance : 0) }}>
        <Action pending={pending} onPress={() => void run(onSubmit)}>
          {submit}
        </Action>
      </View>
    </KeyboardAvoidingView>
  )
}

export function Toast() {
  const { toast, dismissToast } = useStore()
  const p = usePalette()
  const insets = useSafeAreaInsets()
  const [opacity] = useState(() => new Animated.Value(0))
  const visible = !!toast?.visible
  useEffect(() => {
    if (toast?.visible) AccessibilityInfo.announceForAccessibility(toast.undo ? `${toast.text}. Undo available.` : toast.text)
  }, [toast])
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: Platform.OS !== 'web',
    }).start()
  }, [visible, opacity])
  if (!toast) return null
  const undo = toast.undo
  return (
    <Animated.View
      pointerEvents={visible && undo ? 'box-none' : 'none'}
      style={[styles.toast, { opacity, bottom: insets.bottom + 92, backgroundColor: p.ink }]}
    >
      <Icon name={toast.problem ? 'alert' : 'check'} size={18} color={p.canvas} />
      <Text style={{ color: p.canvas, fontWeight: '600', fontSize: 14, flex: 1 }}>{toast.text}</Text>
      {undo && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            dismissToast()
            undo()
          }}
          hitSlop={8}
          style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' }}
        >
          <Text style={{ color: p.canvas, fontWeight: '700', fontSize: 14, textDecorationLine: 'underline' }}>Undo</Text>
        </Pressable>
      )}
    </Animated.View>
  )
}

// Single choice from a short list, shown as wrapping chips.
export function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
  labels,
  optional,
}: {
  label: string
  options: readonly T[]
  value: T | ''
  onChange: (v: T) => void
  labels?: Partial<Record<T, string>>
  optional?: boolean
}) {
  return (
    <View style={{ gap: space.s }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <FieldLabel label={label} optional={optional} />
      <View style={styles.wrap}>
        {options.map((o) => (
          <Chip key={o} label={labels?.[o] ?? o} selected={value === o} onPress={() => onChange(o)} />
        ))}
      </View>
    </View>
  )
}

export function MultiChoices<T extends string>({
  label,
  options,
  value,
  onChange,
  optional,
}: {
  label: string
  options: readonly T[]
  value: readonly T[]
  onChange: (v: T[]) => void
  optional?: boolean
}) {
  return (
    <View style={{ gap: space.s }} accessibilityLabel={label}>
      <FieldLabel label={label} optional={optional} />
      <View style={styles.wrap}>
        {options.map((o) => (
          <Chip
            key={o}
            label={o}
            selected={value.includes(o)}
            onPress={() => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])}
          />
        ))}
      </View>
    </View>
  )
}

export function SwitchField({ label, value, onChange, detail }: { label: string; value: boolean; onChange: (v: boolean) => void; detail?: string }) {
  const p = usePalette()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 44 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <FieldLabel label={label} />
        {detail ? <Text style={[type.small, { color: p.muted }]}>{detail}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: p.accent, false: p.switchOff }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={p.switchOff}
      />
    </View>
  )
}

export function IconButton({
  icon,
  label,
  onPress,
  disabled,
  tint,
}: {
  icon: IconName
  label: string
  onPress: () => void
  disabled?: boolean
  tint?: string
}) {
  const p = usePalette()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { opacity: disabled ? 0.35 : pressed ? 0.5 : 1 }]}
    >
      <Icon name={icon} size={20} color={tint ?? p.accent} />
    </Pressable>
  )
}

// Reorder controls for lists, so order can change without drag gestures.
export function MoveButtons({
  label,
  index,
  count,
  onMove,
}: {
  label: string
  index: number
  count: number
  onMove: (from: number, to: number) => void
}) {
  return (
    <View style={{ flexDirection: 'row' }}>
      <IconButton icon="up" label={`Move ${label} up`} disabled={index === 0} onPress={() => onMove(index, index - 1)} />
      <IconButton icon="down" label={`Move ${label} down`} disabled={index === count - 1} onPress={() => onMove(index, index + 1)} />
    </View>
  )
}

export function moveItem<T>(list: readonly T[], from: number, to: number) {
  const next = [...list]
  const [item] = next.splice(from, 1)
  if (item !== undefined) next.splice(to, 0, item)
  return next
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const p = usePalette()
  const pct = Math.max(0, Math.min(1, value))
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={{ height: 6, borderRadius: 3, backgroundColor: p.fill, overflow: 'hidden' }}
    >
      <View style={{ width: `${pct * 100}%`, height: 6, borderRadius: 3, backgroundColor: p.accent }} />
    </View>
  )
}

export function Notice({ icon = 'alert', title, children }: { icon?: IconName; title?: string; children: ReactNode }) {
  const p = usePalette()
  return (
    <View style={[styles.notice, { backgroundColor: p.fill }]}>
      <Icon name={icon} size={18} color={p.muted} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <Text style={[type.label, { color: p.ink }]}>{title}</Text> : null}
        <Text style={[type.small, { color: p.muted }]}>{children}</Text>
      </View>
    </View>
  )
}

export function Photo({ uri, style, label }: { uri: string; style?: ImageStyle; label?: string }) {
  return (
    <Image
      source={{ uri }}
      style={[{ width: '100%', height: '100%' }, style]}
      contentFit="cover"
      accessibilityLabel={label}
      accessibilityIgnoresInvertColors
    />
  )
}

export function MediaBox({ children, ratio = 1.65, tone = 'sage' }: { children: ReactNode; ratio?: number; tone?: Tone }) {
  const p = usePalette()
  return (
    <View
      style={{
        aspectRatio: ratio,
        borderRadius: radius.media,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: toneColors(p, tone).bg,
      }}
    >
      {children}
    </View>
  )
}

export function Stack2({ children, gap = space.m }: { children: ReactNode; gap?: number }) {
  return <View style={{ gap }}>{children}</View>
}

// Shared states (Z17 to Z23). Each says what happened and what the person can do next.

export function StateView({
  icon,
  title,
  text,
  action,
  onAction,
  secondary,
  onSecondary,
}: {
  icon: IconName
  title: string
  text: string
  action?: string
  onAction?: () => void
  secondary?: string
  onSecondary?: () => void
}) {
  const p = usePalette()
  return (
    <View style={{ gap: space.m, paddingVertical: space.xxl }}>
      <IconTile icon={icon} tone="stone" size={48} />
      <Text accessibilityRole="header" style={[type.greeting, { color: p.ink }]}>
        {title}
      </Text>
      <Text style={[type.body, { color: p.muted }]}>{text}</Text>
      {action && onAction ? <Action onPress={onAction}>{action}</Action> : null}
      {secondary && onSecondary ? (
        <Action secondary onPress={onSecondary}>
          {secondary}
        </Action>
      ) : null}
    </View>
  )
}

export const OfflineState = ({ onRetry }: { onRetry: () => void }) => (
  <StateView
    icon="offline"
    title="You’re offline"
    text="What’s saved on this phone is still here. Anything that needs the internet will work again when you reconnect."
    action="Try again"
    onAction={onRetry}
  />
)

export const ConflictState = ({ onKeepMine, onKeepTheirs }: { onKeepMine: () => void; onKeepTheirs: () => void }) => (
  <StateView
    icon="merge"
    title="This changed somewhere else"
    text="Another device saved a different version. Choose which one to keep. Nothing is overwritten until you choose."
    action="Keep my version"
    onAction={onKeepMine}
    secondary="Use the other version"
    onSecondary={onKeepTheirs}
  />
)

export const PermissionState = ({
  what,
  why,
  onManual,
  manualLabel,
}: {
  what: string
  why: string
  onManual?: () => void
  manualLabel?: string
}) => (
  <StateView
    icon="lock"
    title={`${what} is off`}
    text={`${why} You can turn it on for Her Space in your phone’s Settings at any time.`}
    action={manualLabel}
    onAction={onManual}
  />
)

export const NotFoundState = ({ what, onBack }: { what: string; onBack: () => void }) => (
  <StateView
    icon="search"
    title={`This ${what} isn’t here`}
    text="It may have been removed. Nothing else was changed."
    action="Go back"
    onAction={onBack}
  />
)

export const ErrorState = ({ message, onRetry }: { message?: string; onRetry: () => void }) => (
  <StateView
    icon="alert"
    title="Something went wrong"
    text={message ? `${message} Your saved items weren’t changed.` : 'Your saved items weren’t changed. Try again.'}
    action="Try again"
    onAction={onRetry}
  />
)

export function LoadingState({ rows = 3 }: { rows?: number }) {
  const p = usePalette()
  return (
    <View accessibilityLabel="Loading" accessibilityRole="progressbar" style={{ gap: space.m }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={{ height: 64, borderRadius: radius.control, backgroundColor: p.fill }} />
      ))}
    </View>
  )
}

export const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  notice: { flexDirection: 'row', gap: space.s, padding: space.l, borderRadius: radius.compact, alignItems: 'flex-start' },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.s,
    minHeight: 44,
    marginBottom: space.xs,
  },
  textAction: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    minHeight: 56,
    paddingHorizontal: space.l,
    borderRadius: radius.control,
    borderWidth: 1,
  },
  tile: { alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    minHeight: 64,
    paddingVertical: space.s + 2,
    paddingHorizontal: space.l,
  },
  empty: {
    gap: space.s,
    padding: space.xl,
    borderRadius: radius.media,
    alignItems: 'flex-start',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    paddingHorizontal: space.m,
    minHeight: 44,
  },
  segmented: { flexDirection: 'row', padding: 4, borderRadius: radius.control, gap: 4 },
  segment: { flex: 1, minHeight: 44, borderRadius: radius.control - 4, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
  chip: {
    minHeight: 44,
    paddingHorizontal: space.l,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  checkTarget: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: 52,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.field,
    paddingHorizontal: space.l,
    paddingVertical: 14,
  },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: 44 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  confirm: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  confirmButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.s, alignSelf: 'center' },
  toast: {
    position: 'absolute',
    right: gutter,
    left: gutter,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingVertical: space.m,
    paddingHorizontal: space.l,
    borderRadius: radius.control,
  },
})

