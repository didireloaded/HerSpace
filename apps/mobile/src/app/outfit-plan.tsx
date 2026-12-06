import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { goBack } from '@/hooks'
import { isDateKey, plansOn, todayKey } from '@/model'
import { unavailable } from '@/outfits'
import { useStore } from '@/store'
import { Action, Choices, DateField, Empty, Field, FormSheet, Input, Notice } from '@/ui'

// W10 plan sheet
export default function OutfitPlanSheet() {
  const params = useLocalSearchParams<{ id?: string; day?: string; outfitId?: string }>()
  const { outfitPlans, outfits, garments, plans, save, remove, notify } = useStore()
  const plan = outfitPlans.find((p) => p.id === params.id)
  const [date, setDate] = useState(plan?.date ?? (params.day && isDateKey(params.day) ? params.day : todayKey()))
  const [outfitId, setOutfitId] = useState(plan?.outfitId ?? params.outfitId ?? '')
  const [planId, setPlanId] = useState(plan?.planId ?? '')
  const [note, setNote] = useState(plan?.note ?? '')
  const live = outfits.filter((o) => !o.archived || o.id === outfitId)
  const chosen = outfits.find((o) => o.id === outfitId)
  const away = chosen ? unavailable(chosen, garments) : []
  const events = plansOn(plans, date).filter((e) => e.kind !== 'routine')
  if (!live.length)
    return (
      <Empty icon="layers" title="No outfits yet" text="Create an outfit first, then plan it for a day.">
        <Action onPress={() => router.replace('/outfit')}>Create outfit</Action>
      </Empty>
    )
  return (
    <>
      <Stack.Screen options={{ title: plan ? 'Edit planned look' : 'Plan a look' }} />
      <FormSheet
        submit="Save plan"
        onSubmit={async () => {
          if (!outfitId || !chosen) return 'Choose an outfit.'
          if (!isDateKey(date)) return 'Choose a date.'
          await save('outfitPlan', { date, outfitId, planId: events.some((e) => e.id === planId) ? planId : '', note: note.trim() }, plan?.id)
          goBack()
          notify('Look planned')
        }}
        onDelete={
          plan &&
          (async () => {
            await remove('outfitPlan', plan.id)
            goBack()
            notify('Plan removed')
          })
        }
      >
        <DateField label="Day" value={date} onChange={setDate} />
        <Choices label="Outfit" options={live.map((o) => o.id)} labels={Object.fromEntries(live.map((o) => [o.id, o.name]))} value={outfitId} onChange={setOutfitId} />
        {away.length > 0 && (
          <Notice title="Some pieces aren’t available">
            {`${away.map((g) => g.name).join(', ')} ${away.length === 1 ? 'is' : 'are'} not marked available. You can still plan it.`}
          </Notice>
        )}
        {events.length > 0 && (
          <Choices
            label="For an event"
            optional
            options={['', ...events.map((e) => e.id)]}
            labels={Object.fromEntries([['', 'None'], ...events.map((e) => [e.id, `${e.time} ${e.title}`])])}
            value={planId}
            onChange={setPlanId}
          />
        )}
        <Field label="Note" optional>
          <Input value={note} onChangeText={setNote} maxLength={200} />
        </Field>
      </FormSheet>
    </>
  )
}
