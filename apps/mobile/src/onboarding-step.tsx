import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { space, type, usePalette } from './theme'
import { Action, Screen, Small } from './ui'

export function Step({
  step,
  title,
  intro,
  children,
  next,
  onNext,
  pending,
}: {
  step: number
  title: string
  intro: string
  children: ReactNode
  next: string
  onNext: () => void
  pending?: boolean
}) {
  const p = usePalette()
  return (
    <Screen>
      <View style={{ gap: space.s }}>
        <Small>{`Step ${step} of 5`}</Small>
        <Text accessibilityRole="header" style={[type.greeting, { color: p.ink, fontSize: 24, lineHeight: 30 }]}>
          {title}
        </Text>
        <Text style={[type.body, { color: p.muted }]}>{intro}</Text>
      </View>
      {children}
      <Action pending={pending} onPress={onNext}>
        {next}
      </Action>
    </Screen>
  )
}
