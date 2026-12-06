import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Icon } from '@/icons'
import { radius, space, type, usePalette } from '@/theme'
import { ListGroup, Row, Screen, SearchField, Small } from '@/ui'

const topics = [
  { q: 'Where is my data stored?', a: 'In Her Space on this phone. There’s no account or cloud copy yet, so deleting the app deletes your data. Use Export my data to keep a copy.' },
  { q: 'Who can see my journal?', a: 'Only you. Journal entries aren’t included in search, aren’t shared and never leave this phone unless you export them.' },
  { q: 'Why don’t I get reminders?', a: 'Turn the category on in Notifications and allow notifications for Her Space in your phone’s Settings. Reminders in quiet hours arrive when quiet hours end.' },
  { q: 'How do habits work?', a: 'A habit is a task that repeats. Each day is checked off on its own, so missing a day doesn’t erase earlier ones.' },
  { q: 'How are outfit suggestions chosen?', a: 'By simple rules shown on each card: occasion, season, whether every piece is available, favourites, and what you haven’t worn this week. Weather isn’t used.' },
  { q: 'Are product dates checked?', a: 'No. Opened and use-by dates are the ones you enter. They aren’t a safety guarantee.' },
  { q: 'How do I turn a space off?', a: 'Go to Manage spaces. Turning a space off hides it and its reminders but keeps everything in it.' },
  { q: 'How do I lock the app?', a: 'In Security, turn on App lock. Her Space then asks for Face ID, Touch ID or your passcode when it opens.' },
]

// Z15 Help and support
export default function Help() {
  const p = usePalette()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string>('')
  const q = query.trim().toLowerCase()
  const shown = topics.filter((t) => `${t.q} ${t.a}`.toLowerCase().includes(q))
  return (
    <Screen>
      <SearchField value={query} onChangeText={setQuery} placeholder="Search help" />
      <View style={{ gap: space.s }}>
        {shown.map((t) => {
          const expanded = open === t.q
          return (
            <Pressable
              key={t.q}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => setOpen(expanded ? '' : t.q)}
              style={{ padding: space.l, borderRadius: radius.control, borderWidth: 1, borderColor: p.line, gap: space.s }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s }}>
                <Text style={[type.rowTitle, { color: p.ink, flex: 1 }]}>{t.q}</Text>
                <Icon name={expanded ? 'up' : 'down'} size={18} color={p.muted} />
              </View>
              {expanded ? <Text style={[type.body, { color: p.muted }]}>{t.a}</Text> : null}
            </Pressable>
          )
        })}
        {!shown.length && <Small>No help topics match. Try another word.</Small>}
      </View>
      <ListGroup boxed>
        <Row icon="help" title="Contact support" subtitle="How to reach the team" onPress={() => router.push('/settings/contact')} />
      </ListGroup>
    </Screen>
  )
}
