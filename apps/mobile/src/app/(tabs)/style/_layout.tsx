import { TabStack } from '@/nav'

// Deep links into this tab keep its main screen underneath, so Back always has somewhere to go.
export const unstable_settings = { initialRouteName: 'index' }

export default function Layout() {
  return (
    <TabStack
      title="Style"
      titles={{
        'wardrobe/index': 'Wardrobe',
        'wardrobe/[id]': 'Clothing item',
        'wardrobe/insights': 'Wear history',
        'wardrobe/availability': 'Laundry and lending',
        'outfits/index': 'Saved outfits',
        'outfits/[id]': 'Outfit',
        'outfits/calendar': 'Outfit calendar',
        'outfits/suggest': 'What can I wear?',
        wishlist: 'Wishlist',
        'beauty/index': 'Beauty routines',
        'beauty/products/index': 'Product shelf',
        'beauty/products/[id]': 'Product',
        'beauty/progress': 'Progress gallery',
        'beauty/appointments': 'Beauty appointments',
        'hair/index': 'Hair journey',
        'hair/inspiration': 'Hairstyle inspiration',
      }}
    />
  )
}
