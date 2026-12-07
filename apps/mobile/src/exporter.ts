import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { Platform } from 'react-native'
import type { Library } from './db'
import type { Profile } from './model'

// Z09: a JSON copy of everything you saved, built on this phone. Nothing is uploaded.
// Photos and voice notes are files on the phone; the export lists them but doesn't include them.
export async function exportData(lib: Library, profile: Profile) {
  const at = new Date().toISOString()
  const counts = Object.fromEntries(Object.entries(lib).map(([k, v]) => [k, (v as unknown[]).length]))
  const payload = JSON.stringify({ app: 'Her Space', format: 1, exportedAt: at, profile: { ...profile, exports: undefined }, records: lib }, null, 2)
  const file = `her-space-export-${at.slice(0, 10)}.json`
  if (Platform.OS === 'web') {
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = file
    a.click()
    URL.revokeObjectURL(url)
    return { at, file, counts }
  }
  const target = new File(Paths.cache, file)
  if (target.exists) target.delete()
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing isn’t available on this phone.')
  target.create()
  target.write(payload)
  try {
    await Sharing.shareAsync(target.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your Her Space export' })
  } finally {
    // The export includes the journal. Once it has been handed to the share sheet, don't
    // leave a readable copy in the app's cache.
    if (target.exists) target.delete()
  }
  return { at, file, counts }
}

export const countLabels: Record<string, string> = {
  plans: 'Events',
  tasks: 'Tasks and habits',
  entries: 'Journal entries',
  moods: 'Check-ins',
  periods: 'Recorded periods',
  garments: 'Wardrobe items',
  outfits: 'Outfits',
  outfitPlans: 'Planned looks',
  wears: 'Wears logged',
  wishes: 'Wishlist items',
  projects: 'Goals, trips and occasions',
  routines: 'Routines',
  routineLogs: 'Routine check-offs',
  products: 'Products',
  progress: 'Progress photos',
  hairLogs: 'Hair logs',
  hairStyles: 'Saved hairstyles',
  items: 'List items',
  people: 'People',
  docs: 'Documents',
}
