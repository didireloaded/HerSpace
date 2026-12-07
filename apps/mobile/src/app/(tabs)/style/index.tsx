import { router } from 'expo-router'
import { useState } from 'react'
import { TabScreen } from '@/kit'
import { RootHeader } from '@/nav'
import { useStore } from '@/store'
import { Action, Empty, Segmented } from '@/ui'
import { BeautyBody } from './beauty'
import { HairJourneyBody } from './hair'
import { OutfitsBody } from './outfits'
import { WardrobeBody } from './wardrobe'

type Part = 'wardrobe' | 'outfits' | 'beauty' | 'hair'

// B01 Style. Opens straight on your clothes; the segments switch in place instead of opening menus.
export default function Style() {
  const { profile } = useStore()
  const { wardrobe, routines, hair } = profile.spaces
  const options = [
    ...(wardrobe
      ? [
          { value: 'wardrobe' as const, label: 'Wardrobe' },
          { value: 'outfits' as const, label: 'Outfits' },
        ]
      : []),
    ...(routines ? [{ value: 'beauty' as const, label: 'Beauty' }] : []),
    ...(hair ? [{ value: 'hair' as const, label: 'Hair' }] : []),
  ]
  const [chosen, setChosen] = useState<Part>('wardrobe')
  const part = options.some((o) => o.value === chosen) ? chosen : options[0]?.value

  if (!part) {
    return (
      <TabScreen header={<RootHeader title="Style" />}>
        <Empty icon="settings" title="Style spaces are turned off" text="Your items are still saved. Turn wardrobe, beauty or hair back on to see them here.">
          <Action secondary onPress={() => router.push('/spaces')}>
            Manage spaces
          </Action>
        </Empty>
      </TabScreen>
    )
  }

  const add: Record<Part, () => void> = {
    wardrobe: () => router.push('/garment-add'),
    outfits: () => router.push('/outfit'),
    beauty: () => router.push('/routine'),
    hair: () => router.push('/hair-log'),
  }

  return (
    <TabScreen header={<RootHeader title="Style" onAdd={add[part]} />}>
      {options.length > 1 ? <Segmented label="Style sections" options={options} value={part} onChange={setChosen} /> : null}
      {part === 'wardrobe' ? <WardrobeBody /> : null}
      {part === 'outfits' ? <OutfitsBody /> : null}
      {part === 'beauty' ? <BeautyBody /> : null}
      {part === 'hair' ? <HairJourneyBody /> : null}
    </TabScreen>
  )
}
