import { router } from 'expo-router'
import { useStore } from '@/store'
import { Body, ListGroup, Row, Screen, SectionHead } from '@/ui'

// B01 Style. Spaces you turned off are left out; the tab itself never moves.
export default function Style() {
  const { profile } = useStore()
  const { wardrobe, routines, hair } = profile.spaces
  return (
    <Screen>
      <Body muted>Make the most of what you already own.</Body>
      {wardrobe ? (
        <>
          <SectionHead title="Wardrobe" />
          <ListGroup>
            <Row icon="shirt" title="Wardrobe" subtitle="Your clothes and accessories" onPress={() => router.push('/style/wardrobe')} />
            <Row icon="layers" tone="stone" title="Outfits" subtitle="Build and plan your looks" onPress={() => router.push('/style/outfits')} />
            <Row icon="calendar" tone="stone" title="Outfit calendar" subtitle="Looks planned by day" onPress={() => router.push('/style/outfits/calendar')} />
            <Row icon="sparkle" tone="stone" title="What can I wear?" subtitle="Suggestions from your saved looks" onPress={() => router.push('/style/outfits/suggest')} />
            <Row icon="bag" tone="stone" title="Wishlist" subtitle="Things you’re thinking about" onPress={() => router.push('/style/wishlist')} />
          </ListGroup>
        </>
      ) : null}
      {routines ? (
        <>
          <SectionHead title="Beauty" />
          <ListGroup>
            <Row icon="sparkle" tone="lilac" title="Beauty routines" subtitle="Your steps, checked off each day" onPress={() => router.push('/style/beauty')} />
            <Row icon="package" tone="lilac" title="Product shelf" subtitle="Opened and use-by dates you entered" onPress={() => router.push('/style/beauty/products')} />
            <Row icon="image" tone="lilac" title="Progress gallery" subtitle="Private photos over time" onPress={() => router.push('/style/beauty/progress')} />
            <Row icon="scissors" tone="lilac" title="Appointments" subtitle="Salon, nails and treatments" onPress={() => router.push('/style/beauty/appointments')} />
          </ListGroup>
        </>
      ) : null}
      {hair ? (
        <>
          <SectionHead title="Hair" />
          <ListGroup>
            <Row icon="droplet" title="Hair journey" subtitle="Wash days, styles, treatments and trims" onPress={() => router.push('/style/hair')} />
            <Row icon="image" title="Hairstyle inspiration" subtitle="Styles you saved" onPress={() => router.push('/style/hair/inspiration')} />
          </ListGroup>
        </>
      ) : null}
      {!wardrobe || !routines || !hair ? (
        <ListGroup>
          <Row icon="settings" title="Manage spaces" subtitle="Turn wardrobe, beauty or hair back on" onPress={() => router.push('/spaces')} />
        </ListGroup>
      ) : null}
    </Screen>
  )
}
