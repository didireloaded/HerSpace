import { formatMoney } from '@her-space/domain'
import { router, Stack, type Href } from 'expo-router'
import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { confirmOwner, lockSupport } from '@/lock'
import { itemsIn, longDate, type Item } from '@/model'
import { useStore } from '@/store'
import { space, type, usePalette } from '@/theme'
import { Action, ErrorState, FormError, ListGroup, LoadingState, PrivacyNote, Row, Screen, Small } from '@/ui'

// CAREER-05 Salary history. Shows only amounts she typed, behind the phone's own owner check each visit.
// It does not compare to the market, show percent raises, forecast or advise, and nothing is shown on other screens.
const unitLabels: Record<string, string> = { month: 'per month', year: 'per year', hour: 'per hour' }

type Gate = 'checking' | 'locked' | 'open' | 'open-unprotected'

export default function SalaryHistory() {
  const p = usePalette()
  const { status, reload, items } = useStore()
  const [gate, setGate] = useState<Gate>('checking')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let live = true
    void lockSupport()
      .then((s) => live && setGate(s === 'ready' ? 'locked' : 'open-unprotected'))
      .catch(() => live && setGate('locked'))
    return () => {
      live = false
    }
  }, [])

  async function unlock() {
    setPending(true)
    setError('')
    try {
      if (await confirmOwner('Show salary history')) setGate('open')
      else setError('Not confirmed, so the amounts stay hidden.')
    } catch {
      setError('Couldn’t check your Face ID, Touch ID or passcode. Try again.')
    } finally {
      setPending(false)
    }
  }

  if (status.state === 'error')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Salary history' }} />
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading' || gate === 'checking')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Salary history' }} />
        <LoadingState rows={3} />
      </Screen>
    )

  if (gate === 'locked')
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Salary history' }} />
        <PrivacyNote>Your salary amounts stay hidden until your phone confirms it is you.</PrivacyNote>
        <FormError message={error} />
        <Action icon="lock" pending={pending} onPress={() => void unlock()}>
          Show salary history
        </Action>
      </Screen>
    )

  const entries = itemsIn(items, 'salary')
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Salary history' }} />
      {gate === 'open-unprotected' ? (
        <Small>This phone has no Face ID, Touch ID or passcode set up, so the list is shown without a check.</Small>
      ) : (
        <PrivacyNote>Private. Only on this screen, never on Today, in search or in notifications.</PrivacyNote>
      )}
      <Action icon="plus" onPress={() => router.push('/life/work/salary/edit' as Href)}>
        Add an entry
      </Action>
      {entries.length ? (
        <ListGroup>
          {entries.map((e, i) => (
            <Row
              key={e.id}
              icon="bag"
              title={amountLine(e)}
              subtitle={subtitle(e, entries[i + 1])}
              onPress={() => router.push(`/life/work/salary/edit?id=${e.id}` as Href)}
            />
          ))}
        </ListGroup>
      ) : (
        <View style={{ gap: space.s, paddingVertical: space.m }}>
          <Text style={[type.rowTitle, { color: p.ink }]}>No salary entries yet</Text>
          <Small>Add each pay level with its start date. Nothing is filled in for you and nothing is compared.</Small>
        </View>
      )}
    </Screen>
  )
}

function amountLine(e: Item) {
  if (e.amountMinor === null) return 'No amount entered'
  const period = unitLabels[e.unit]
  const text = formatMoney({ amountMinor: e.amountMinor, currency: e.currency })
  return period ? `${text} ${period}` : text
}

function subtitle(e: Item, older: Item | undefined) {
  const basis = e.fields.basis === 'gross' ? 'before tax' : e.fields.basis === 'net' ? 'after tax' : ''
  const parts = [e.name || 'Untitled role', e.fields.employer, basis, `from ${longDate(e.date)}`]
  const diff = older ? difference(e, older) : ''
  if (diff) parts.push(diff)
  return parts.filter(Boolean).join(' · ')
}

// Exact difference to the previous entry, only when currency and period match.
function difference(e: Item, older: Item) {
  if (e.amountMinor === null || older.amountMinor === null) return ''
  if (e.currency !== older.currency || e.unit !== older.unit) return ''
  const delta = e.amountMinor - older.amountMinor
  if (delta === 0) return 'same as the previous entry'
  const text = formatMoney({ amountMinor: Math.abs(delta), currency: e.currency })
  return `${delta > 0 ? '+' : '-'}${text} from the previous entry`
}
