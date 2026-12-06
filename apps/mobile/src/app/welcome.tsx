import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon } from '@/icons'
import { space, type, usePalette } from '@/theme'
import { Action, PrivacyNote } from '@/ui'

// A01 Welcome. No sign-in yet: accounts aren’t connected, so nothing pretends to offer one.
export default function Welcome() {
  const p = usePalette()
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: p.canvas, paddingTop: insets.top + space.x4, paddingBottom: insets.bottom + space.xxl, paddingHorizontal: space.xxl, justifyContent: 'space-between' }}>
      <View style={{ gap: space.l }}>
        <View style={{ flexDirection: 'row', gap: space.s }}>
          {(['calendar', 'shirt', 'journal'] as const).map((icon) => (
            <View key={icon} style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: p.sage, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={icon} size={24} color={p.accent} />
            </View>
          ))}
        </View>
        <Text accessibilityRole="header" style={{ fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.6, color: p.ink }}>
          Her Space
        </Text>
        <Text style={[type.body, { color: p.muted, fontSize: 18, lineHeight: 26 }]}>
          Your days, your wardrobe and your routines, kept together in one private place.
        </Text>
      </View>
      <View style={{ gap: space.m }}>
        <Action onPress={() => router.push('/onboarding/profile')}>Set up my space</Action>
        <PrivacyNote>No account needed. Everything stays on this phone.</PrivacyNote>
      </View>
    </View>
  )
}
