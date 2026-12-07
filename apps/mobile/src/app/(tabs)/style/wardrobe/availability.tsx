import { router } from 'expo-router'
import { View } from 'react-native'
import { stripMeta } from '@/hooks'
import { availabilityLabels, isWearable, relativeDay, type Availability } from '@/model'
import { SpaceOff } from '@/space-off'
import { errorText, useStore } from '@/store'
import { Empty, IconButton, ListGroup, Row, Screen, SectionHead } from '@/ui'

// W15 Laundry and lending
export default function AvailabilityList() {
  const { garments, profile, save, notify } = useStore()
  if (!profile.spaces.wardrobe) return <SpaceOff title="Laundry and lending" space="Wardrobe" />
  const groups: Availability[] = ['laundry', 'repair', 'lent', 'donate', 'archived']
  const away = garments.filter((g) => !isWearable(g.status))
  if (!away.length)
    return (
      <Screen>
        <Empty icon="laundry" title="Everything is available" text="Mark an item as in the laundry, with the tailor, lent out, to donate or archived from its page, and it shows here." />
      </Screen>
    )
  return (
    <Screen>
      {groups.map((status) => {
        const items = away.filter((g) => g.status === status)
        if (!items.length) return null
        return (
          <View key={status}>
            <SectionHead title={availabilityLabels[status]} />
            <ListGroup>
              {items.map((g) => (
                <Row
                  key={g.id}
                  icon="shirt"
                  title={g.name}
                  subtitle={status === 'lent' ? [g.lentTo && `To ${g.lentTo}`, g.returnBy && `Due back ${relativeDay(g.returnBy)}`].filter(Boolean).join(' · ') || undefined : g.category}
                  onPress={() => router.push({ pathname: '/availability', params: { id: g.id } })}
                  right={
                    <IconButton
                      icon="check"
                      label={`Mark ${g.name} available`}
                      onPress={() =>
                        void save('garment', { ...stripMeta(g), status: 'available', lentTo: '', returnBy: '' }, g.id)
                          .then(() => notify(`${g.name} is available`))
                          .catch((cause) => notify(errorText(cause), true))
                      }
                    />
                  }
                />
              ))}
            </ListGroup>
          </View>
        )
      })}
    </Screen>
  )
}
