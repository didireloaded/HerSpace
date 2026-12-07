import { formatMoney, parseMoneyInput, type CurrencyCode, type VoiceSegment } from '@her-space/domain'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Card } from '@/kit'
import { currencies } from '@/model'
import { radius, space, type, usePalette } from '@/theme'
import { Action, Body, Choices, DateField, Field, FormError, Input, Pair, Small } from '@/ui'

// One editable card per spoken segment. Nothing here writes to storage on its own: the parent
// passes `onSave`, which runs only after the user taps Save.
export type VoiceDraft =
  | { key: string; kind: 'purchase'; item: string; amount: string; currency: CurrencyCode; date: string; checks: ('amount' | 'item' | 'date')[] }
  | { key: string; kind: 'task'; text: string; due: string }
  | { key: string; kind: 'diary'; text: string }

export function draftsFrom(segments: VoiceSegment[], fallback: CurrencyCode): VoiceDraft[] {
  return segments.map((s, i): VoiceDraft => {
    const key = `draft-${i}`
    if (s.kind === 'purchase')
      return {
        key,
        kind: 'purchase',
        item: s.item,
        amount: s.amount ? minorText(s.amount.amountMinor) : '',
        currency: s.amount?.currency ?? fallback,
        date: s.flags.includes('date') ? '' : (s.date ?? ''),
        checks: s.flags,
      }
    if (s.kind === 'task') return { key, kind: 'task', text: s.text, due: s.date ?? '' }
    return { key, kind: 'diary', text: s.text }
  })
}

const kindLine = { purchase: 'Purchase', task: 'Task', diary: 'Diary note' } as const

export function VoiceDraftList({
  initial,
  onSave,
  onDone,
  onCancel,
}: {
  initial: VoiceDraft[]
  // Writes one purchase or task. Diary drafts are not passed here; they go to the entry form.
  onSave: (draft: Extract<VoiceDraft, { kind: 'purchase' | 'task' }>) => Promise<void>
  onDone: (diaryText: string, saved: number) => void
  onCancel: () => void
}) {
  const [drafts, setDrafts] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [savedCount, setSavedCount] = useState(0)

  const patch = (key: string, change: Partial<VoiceDraft>) =>
    setDrafts((list) => list.map((d) => (d.key === key ? ({ ...d, ...change } as VoiceDraft) : d)))
  const remove = (key: string) => setDrafts((list) => list.filter((d) => d.key !== key))

  async function confirm() {
    setError('')
    for (const d of drafts) {
      if (d.kind === 'purchase') {
        const parsed = d.amount.trim() ? parseMoneyInput(d.amount, d.currency) : null
        if (!parsed || parsed.amountMinor <= 0) return setError(`Add the amount for "${d.item || 'the purchase'}", or remove it.`)
        if (!d.date) return setError(`Add the date for "${d.item || 'the purchase'}", or remove it.`)
        if (!d.item.trim()) return setError('Add what you bought, or remove that purchase.')
      }
      if (d.kind === 'task' && !d.text.trim()) return setError('Add a title to the task, or remove it.')
    }
    setBusy(true)
    let saved = savedCount
    let rest = drafts
    try {
      for (const d of drafts) {
        if (d.kind === 'diary') continue
        await onSave(d)
        saved += 1
        // A saved card leaves the list, so a retry after a failure never writes it twice.
        rest = rest.filter((x) => x.key !== d.key)
        setDrafts(rest)
        setSavedCount(saved)
      }
    } catch {
      setError('Couldn’t save everything. What was saved is gone from this list; try the rest again.')
      setBusy(false)
      return
    }
    setBusy(false)
    const diary = rest
      .filter((d): d is Extract<VoiceDraft, { kind: 'diary' }> => d.kind === 'diary')
      .map((d) => d.text.trim())
      .filter(Boolean)
      .join('\n')
    onDone(diary, saved)
  }

  const count = drafts.length
  return (
    <View style={{ gap: space.m }}>
      <Body muted>Check each draft. Nothing is saved until you tap Save.</Body>
      {drafts.map((d) => (
        <DraftCard key={d.key} draft={d} onChange={(c) => patch(d.key, c)} onRemove={() => remove(d.key)} />
      ))}
      {count === 0 ? <Small>No drafts left. Cancel to go back, or record again.</Small> : null}
      <FormError message={error} />
      <Action pending={busy} disabled={count === 0} onPress={() => void confirm()}>
        {count === 1 ? 'Save 1 draft' : `Save ${count} drafts`}
      </Action>
      <Action secondary disabled={busy} onPress={onCancel}>
        Cancel
      </Action>
    </View>
  )
}

function DraftCard({ draft, onChange, onRemove }: { draft: VoiceDraft; onChange: (c: Partial<VoiceDraft>) => void; onRemove: () => void }) {
  const p = usePalette()
  const parsed = draft.kind === 'purchase' && draft.amount.trim() ? parseMoneyInput(draft.amount, draft.currency) : null
  return (
    <Card style={{ borderRadius: radius.media, gap: space.m }}>
      <Text style={[type.label, { color: p.ink }]}>{kindLine[draft.kind]}</Text>
      {draft.kind === 'purchase' ? (
        <>
          <Field label="What you bought">
            <Input value={draft.item} onChangeText={(item) => onChange({ item })} maxLength={120} placeholder="Linen shirt" />
          </Field>
          {draft.checks.includes('item') && !draft.item.trim() ? <Check text="Check this: the item wasn’t clear." /> : null}
          <Pair>
            <Field label="Amount">
              <Input value={draft.amount} onChangeText={(amount) => onChange({ amount })} keyboardType="decimal-pad" placeholder="0.00" maxLength={14} />
            </Field>
            <View style={{ flex: 1 }}>
              <Choices label="Currency" options={currencies} value={draft.currency} onChange={(currency) => onChange({ currency })} />
            </View>
          </Pair>
          {draft.checks.includes('amount') && !draft.amount.trim() ? <Check text="Check this: the amount wasn’t clear." /> : null}
          {parsed ? <Small>{formatMoney(parsed)}</Small> : null}
          <DateField label="Purchase date" value={draft.date} onChange={(date) => onChange({ date })} />
          {draft.checks.includes('date') && !draft.date ? <Check text="Check this: the date wasn’t clear." /> : null}
        </>
      ) : (
        <Field label={draft.kind === 'task' ? 'Task' : 'Note'}>
          <Input value={draft.text} onChangeText={(text) => onChange({ text })} maxLength={draft.kind === 'task' ? 100 : 2000} multiline={draft.kind === 'diary'} />
        </Field>
      )}
      {draft.kind === 'task' && draft.due ? <Small>Due {draft.due}</Small> : null}
      <View style={{ alignItems: 'flex-start' }}>
        <Action secondary onPress={onRemove} style={{ alignSelf: 'flex-start' }}>
          Remove
        </Action>
      </View>
    </Card>
  )
}

function Check({ text }: { text: string }) {
  const p = usePalette()
  return <Text style={[type.small, { color: p.accent }]}>{text}</Text>
}

// Minor units to an input string without floating point, e.g. 1250 becomes "12.50".
function minorText(minor: number) {
  const digits = String(Math.abs(minor)).padStart(3, '0')
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`
}
