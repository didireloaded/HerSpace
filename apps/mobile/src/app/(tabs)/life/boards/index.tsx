import { router, Stack, type Href } from 'expo-router'
import { Platform } from 'react-native'
import { itemsIn } from '@/model'
import { useStore } from '@/store'
import { ErrorState, ListGroup, LoadingState, PrivacyNote, Row, Screen } from '@/ui'

export type BoardArea = 'fashion' | 'home' | 'nails' | 'event' | 'vision' | 'photo'

export const boardAreas: { key: BoardArea; title: string; blurb: string }[] = [
  { key: 'fashion', title: 'Fashion', blurb: 'Outfits and looks' },
  { key: 'home', title: 'Home and interiors', blurb: 'Rooms, colours and materials' },
  { key: 'nails', title: 'Nails', blurb: 'Designs and shapes' },
  { key: 'event', title: 'Events', blurb: 'Decor, themes and layouts' },
  { key: 'vision', title: 'Vision board', blurb: 'What you are working towards' },
  { key: 'photo', title: 'Photography', blurb: 'Compositions and light' },
]

export const isBoardArea = (value: string | undefined): value is BoardArea => boardAreas.some((a) => a.key === value)

// STYLE-09, HOME-05, BEAUTY-10, EVENT-09, LEARN-14, CONTENT-04 board areas. Shows counts of images you saved. Nothing is fetched, suggested or shared.
export default function Boards() {
  const { status, reload, items } = useStore()
  const header = <Stack.Screen options={{ title: 'Inspiration boards' }} />
  if (status.state === 'error')
    return (
      <Screen>
        {header}
        <ErrorState message={status.message} onRetry={reload} />
      </Screen>
    )
  if (status.state === 'loading')
    return (
      <Screen>
        {header}
        <LoadingState rows={6} />
      </Screen>
    )
  const saved = itemsIn(items, 'inspiration')
  return (
    <Screen>
      {header}
      <ListGroup>
        {boardAreas.map((a) => {
          const count = saved.filter((i) => i.status === a.key && i.photo).length
          return (
            <Row
              key={a.key}
              icon="image"
              title={a.title}
              subtitle={`${count} ${count === 1 ? 'image' : 'images'} · ${a.blurb}`}
              onPress={() => router.push(`/life/boards/${a.key}` as Href)}
            />
          )
        })}
      </ListGroup>
      <PrivacyNote>
        {Platform.OS === 'web'
          ? 'Boards hold your own photos and screenshots. Nothing is suggested, and boards are private.'
          : 'Boards hold your own photos and screenshots. They stay on this phone, nothing is suggested, and boards are private.'}
      </PrivacyNote>
    </Screen>
  )
}
