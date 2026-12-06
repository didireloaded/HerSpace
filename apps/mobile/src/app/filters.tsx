import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '@/hooks'
import { applyFilters } from '@/wardrobe'
import { availabilities, availabilityLabels, categories, noFilters, occasions, seasons, type Availability, type WardrobeFilters } from '@/model'
import { errorText, useStore } from '@/store'
import { space } from '@/theme'
import { Action, Chip, FieldLabel, FormError, MultiChoices, Screen, Small, SwitchField } from '@/ui'

// W06 Wardrobe filters. Within a group any choice matches; across groups all must match.
export default function Filters() {
  const { garments, profile, updateProfile } = useStore()
  const [draft, setDraft] = useState<WardrobeFilters>(profile.filters)
  const [error, setError] = useState('')
  const count = applyFilters(garments, draft).length
  const set = <K extends keyof WardrobeFilters>(key: K, value: WardrobeFilters[K]) => setDraft((d) => ({ ...d, [key]: value }))
  return (
    <Screen>
      <MultiChoices label="Category" options={categories} value={draft.categories} onChange={(v) => set('categories', v)} />
      <MultiChoices label="Season" options={seasons} value={draft.seasons} onChange={(v) => set('seasons', v)} />
      <MultiChoices label="Occasion" options={occasions} value={draft.occasions} onChange={(v) => set('occasions', v)} />
      <View style={{ gap: space.s }}>
        <FieldLabel label="Availability" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {availabilities.map((a) => (
            <Chip
              key={a}
              label={availabilityLabels[a]}
              selected={draft.statuses.includes(a)}
              onPress={() => set('statuses', draft.statuses.includes(a) ? draft.statuses.filter((x) => x !== a) : [...draft.statuses, a as Availability])}
            />
          ))}
        </View>
      </View>
      <SwitchField label="Favourites only" value={draft.favourites} onChange={(v) => set('favourites', v)} />
      <Small>Within a group, any choice matches. Across groups, items must match every group you use.</Small>
      <FormError message={error} />
      <Action
        onPress={() =>
          void updateProfile((current) => ({ ...current, filters: draft }))
            .then(() => goBack())
            .catch((cause) => setError(errorText(cause)))
        }
      >
        {`Show ${count} ${count === 1 ? 'item' : 'items'}`}
      </Action>
      <Action secondary onPress={() => setDraft(noFilters)}>
        Reset all
      </Action>
    </Screen>
  )
}
