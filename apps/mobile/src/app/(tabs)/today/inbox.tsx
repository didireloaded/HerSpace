import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { todayKey } from '@/model'
import { buildNotices } from '@/notices'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Empty, FormError, ListGroup, Row, Screen, SectionHead, Small } from '@/ui'

// T08 Notifications, built on this phone from your own records.
export default function Inbox() {
  const store = useStore()
  const { profile, updateProfile } = store
  const [error, setError] = useState('')
  const notices = buildNotices(store, profile, todayKey())
  const unread = notices.filter((n) => !profile.readNotices.includes(n.key))
  const read = notices.filter((n) => profile.readNotices.includes(n.key))

  function markRead(keys: string[]) {
    setError('')
    // Keep the list short: only keys for notices that still exist plus the new ones.
    const live = new Set(notices.map((n) => n.key))
    return updateProfile((current) => ({
      ...current,
      readNotices: [...new Set([...current.readNotices.filter((k) => live.has(k)), ...keys])],
    })).catch((cause) => setError(errorText(cause)))
  }

  if (!notices.length)
    return (
      <Screen>
        <Empty icon="inbox" title="You’re all caught up" text="Overdue tasks, today’s events, products near their date and items due back will show here." />
        <Small>Reminders on your lock screen are set in Profile and settings, under Notifications.</Small>
      </Screen>
    )

  return (
    <Screen>
      <View style={{ gap: space.m }}>
        <FormError message={error} />
        {unread.length > 0 && (
          <Action secondary onPress={() => void markRead(unread.map((n) => n.key))}>
            Mark all as read
          </Action>
        )}
      </View>
      {unread.length > 0 && (
        <View>
          <SectionHead title="New" />
          <ListGroup>
            {unread.map((n) => (
              <Row
                key={n.key}
                icon={n.icon}
                title={n.title}
                subtitle={n.detail}
                onPress={() => {
                  void markRead([n.key])
                  router.push(n.href)
                }}
              />
            ))}
          </ListGroup>
        </View>
      )}
      {read.length > 0 && (
        <View>
          <SectionHead title="Earlier" />
          <ListGroup>
            {read.map((n) => (
              <Row key={n.key} icon={n.icon} tone="stone" title={n.title} subtitle={n.detail} onPress={() => router.push(n.href)} />
            ))}
          </ListGroup>
        </View>
      )}
    </Screen>
  )
}
